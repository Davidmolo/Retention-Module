import { readFileSync, existsSync } from "fs";
import path from "path";
import { axisDotCentile } from "./ciNormalCentile";
import { getCiWordForSelection } from "./ciInventory";
import type { IdealProfile, TraitAxis, TraitScores } from "./types";
import { TRAIT_AXES } from "./types";

type PatternProto = {
  key: string;
  label: string;
  delta: { A: number; B: number; C: number; D: number };
};

const PRIMARY: ("A" | "B" | "C" | "D")[] = ["A", "B", "C", "D"];

export type CiSectionResult = {
  raw: Record<TraitAxis, number>;
  dot: Record<TraitAxis, number>;
  arrow: number;
  delta: Record<"A" | "B" | "C" | "D", number>;
  euRaw: number;
  patternKey: string;
  patternLabel: string;
  avoidant: boolean;
  scores: TraitScores;
};

let protoCache: { chameleonMaxAbsDelta: number; patterns: PatternProto[] } | null = null;

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

function prototypesPath() {
  return (
    process.env.CULTURE_CI_PROTOTYPES_PATH?.trim() ||
    path.join(process.cwd(), "data", "culture", "ci-pattern-prototypes.json")
  );
}

function prototypes() {
  if (protoCache) return protoCache;
  const raw = readJson<{ chameleonMaxAbsDelta: number; patterns: PatternProto[] }>(prototypesPath());
  protoCache = raw;
  return protoCache;
}

/** Updated Normal centile, floor 1. Index = raw L count; last value is the floor. */
const L_DOTS = {
  survey: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 1],
  job: [8, 6, 5, 4, 2, 1, 1, 1],
} as const;

function logicDot(raw: number, section: "survey" | "job"): number {
  const table = L_DOTS[section];
  return table[Math.min(Math.max(raw, 0), table.length - 1)] ?? 1;
}

function centreDelta(d: PatternProto["delta"]) {
  const m = (d.A + d.B + d.C + d.D) / 4;
  return { A: d.A - m, B: d.B - m, C: d.C - m, D: d.D - m };
}

/** R10T1 benchmark: low A/B, patient Pace, modest Detail → Craftsman not Operator. */
function craftsmanOverOperator(dots: Record<"A" | "B" | "C" | "D", number>): {
  patternKey: string;
  patternLabel: string;
} | null {
  const { A, B, C, D } = dots;
  const arrow = (A + B + C + D) / 4;
  if (A <= 2 && B <= 2 && C >= 3 && D >= 2 && D <= 3 && C - arrow >= 1) {
    return { patternKey: "craftsman", patternLabel: "Craftsman" };
  }
  return null;
}

function classifyByDotShape(dots: Record<"A" | "B" | "C" | "D", number>): {
  patternKey: string;
  patternLabel: string;
} | null {
  const { A, B, C, D } = dots;
  if (A >= C + 1 && B >= C + 1 && A >= D - 0.5 && B >= D - 0.5 && Math.abs(A - B) <= 1) {
    return { patternKey: "persuader", patternLabel: "Persuader" };
  }
  if (
    A >= B &&
    D >= B &&
    A >= C + 1 &&
    D >= C + 1 &&
    Math.abs(A - D) <= 1 &&
    (A > B + 0.5 || D > B + 0.5)
  ) {
    return { patternKey: "technical_expert", patternLabel: "Technical Expert" };
  }
  return null;
}

function classify(delta: Record<"A" | "B" | "C" | "D", number>, euRaw: number, dots: Record<"A" | "B" | "C" | "D", number>): {
  patternKey: string;
  patternLabel: string;
} {
  if (euRaw <= 10) return { patternKey: "avoidant", patternLabel: "Avoidant" };

  const shape = classifyByDotShape(dots);
  if (shape) return shape;

  const craftsman = craftsmanOverOperator(dots);
  if (craftsman) return craftsman;

  const maxAbs = Math.max(...PRIMARY.map((a) => Math.abs(delta[a])));
  if (maxAbs < prototypes().chameleonMaxAbsDelta) {
    return { patternKey: "chameleon", patternLabel: "Chameleon" };
  }

  let best = prototypes().patterns[0]!;
  let bestD = Infinity;
  for (const p of prototypes().patterns) {
    const c = centreDelta(p.delta);
    let sum = 0;
    for (const a of PRIMARY) {
      const diff = delta[a] - c[a];
      sum += diff * diff;
    }
    const dist = Math.sqrt(sum);
    if (dist < bestD) {
      bestD = dist;
      best = p;
    }
  }
  return { patternKey: best.key, patternLabel: best.label };
}

export function scoreCiSection(
  wordIds: string[],
  section: "survey" | "job",
): CiSectionResult {
  const raw = { A: 0, B: 0, C: 0, D: 0, L: 0, I: 0 } as Record<TraitAxis, number>;
  let euRaw = 0;

  for (const id of wordIds) {
    const w = getCiWordForSelection(id);
    if (!w) continue;
    if (w.scale) {
      raw[w.scale] += 1;
      if (w.scale === "A" || w.scale === "B" || w.scale === "C" || w.scale === "D") {
        euRaw += 1;
      }
    }
  }

  const dot = {} as Record<TraitAxis, number>;
  for (const axis of TRAIT_AXES) {
    if (axis === "L") {
      dot.L = logicDot(raw.L, section);
      continue;
    }
    dot[axis] = axisDotCentile(axis, raw[axis], section);
  }

  const arrow = (dot.A + dot.B + dot.C + dot.D) / 4;
  const delta = {
    A: dot.A - arrow,
    B: dot.B - arrow,
    C: dot.C - arrow,
    D: dot.D - arrow,
  };

  const { patternKey, patternLabel } = classify(delta, euRaw, {
    A: dot.A,
    B: dot.B,
    C: dot.C,
    D: dot.D,
  });
  const avoidant = euRaw <= 10;

  const scores: TraitScores = {
    A: dot.A,
    B: dot.B,
    C: dot.C,
    D: dot.D,
    L: dot.L,
    I: dot.I,
    EU: euRaw,
  };

  return { raw, dot, arrow, delta, euRaw, patternKey, patternLabel, avoidant, scores };
}

export function scoreCiSession(section1WordIds: string[], section2WordIds: string[]) {
  const trait = scoreCiSection(section1WordIds, "survey");
  const job = scoreCiSection(section2WordIds, "job");
  return {
    trait,
    job,
    patternKey: trait.patternKey,
    patternLabel: trait.patternLabel,
    jobPatternKey: job.patternKey,
    jobPatternLabel: job.patternLabel,
    avoidant: trait.avoidant || job.avoidant,
  };
}

export function matchPercentCi(
  trait: TraitScores,
  job: TraitScores,
  ideal: IdealProfile,
): number {
  let distance = 0;
  for (const axis of PRIMARY) {
    const blend = trait[axis] * 0.6 + job[axis] * 0.4;
    distance += Math.abs(blend - ideal.axisScores[axis]);
  }
  const maxDistance = PRIMARY.length * 10;
  let axisFit = 1 - distance / maxDistance;

  const eu = trait.EU;
  let euFit = 1;
  if (ideal.euMax > ideal.euMin) {
    if (eu < ideal.euMin) euFit = eu / ideal.euMin;
    else if (eu > ideal.euMax) euFit = ideal.euMax / Math.max(eu, 1);
  }

  const raw = axisFit * 0.88 + euFit * 0.12;
  return Math.min(100, Math.max(0, Math.round(raw * 100)));
}