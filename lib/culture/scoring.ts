import {
  TRAIT_AXES,
  type IdealProfile,
  type TraitAxis,
  type TraitScores,
} from "./types";
import { getWordById } from "./wordBank";

function emptyTotals(): Record<TraitAxis, number> {
  return { A: 0, B: 0, C: 0, D: 0, L: 0, I: 0 };
}

export function scoreSelectedWords(wordIds: string[]): {
  scores: TraitScores;
  avoidant: boolean;
} {
  const totals = emptyTotals();
  let hits = 0;

  for (const id of wordIds) {
    const word = getWordById(id);
    if (!word) continue;
    hits += 1;
    for (const axis of TRAIT_AXES) {
      totals[axis] += word.weights[axis] ?? 0;
    }
  }

  const avoidant = hits < 3;
  const maxPerAxis = 8;
  const scores = {} as TraitScores;
  for (const axis of TRAIT_AXES) {
    const raw = totals[axis];
    const normalized = Math.round(((raw + maxPerAxis) / (maxPerAxis * 2)) * 10);
    scores[axis] = Math.min(10, Math.max(0, normalized));
  }
  const eu = Math.min(
    64,
    Math.max(
      0,
      Math.round(
        ((hits + TRAIT_AXES.reduce((s, a) => s + scores[a], 0) / 6) / 14) * 50,
      ),
    ),
  );
  scores.EU = avoidant ? 0 : eu;
  return { scores, avoidant };
}

export function matchPercent(
  trait: TraitScores,
  job: TraitScores,
  ideal: IdealProfile,
): number {
  let distance = 0;
  for (const axis of TRAIT_AXES) {
    const target = ideal.axisScores[axis];
    const blend = trait[axis] * 0.6 + job[axis] * 0.4;
    distance += Math.abs(blend - target);
  }
  const maxDistance = TRAIT_AXES.length * 10;
  const axisFit = 1 - distance / maxDistance;
  const eu = trait.EU;
  let euFit = 1;
  if (ideal.euMax > ideal.euMin) {
    if (eu < ideal.euMin) euFit = eu / ideal.euMin;
    else if (eu > ideal.euMax) euFit = ideal.euMax / eu;
    else euFit = 1;
  }
  const raw = axisFit * 0.85 + euFit * 0.15;
  return Math.min(100, Math.max(0, Math.round(raw * 100)));
}

const PATTERN_RULES: {
  key: string;
  label: string;
  dominant: (s: TraitScores) => boolean;
}[] = [
  { key: "driver", label: "Driver", dominant: (s) => s.A >= 7 && s.C >= 6 },
  { key: "connector", label: "Connector", dominant: (s) => s.B >= 7 },
  {
    key: "analyst",
    label: "Analyst",
    dominant: (s) => s.L >= 7 && s.D >= 5,
  },
  { key: "innovator", label: "Innovator", dominant: (s) => s.I >= 7 },
  {
    key: "stabilizer",
    label: "Stabilizer",
    dominant: (s) => s.D >= 7 && s.C <= 5,
  },
  { key: "balanced", label: "Balanced", dominant: () => true },
];

export function assignPattern(
  traitScores: TraitScores,
  avoidant: boolean,
): { patternKey: string; patternLabel: string } {
  if (avoidant) {
    return { patternKey: "low_engagement", patternLabel: "Low engagement" };
  }
  for (const rule of PATTERN_RULES) {
    if (rule.key !== "balanced" && rule.dominant(traitScores)) {
      return { patternKey: rule.key, patternLabel: rule.label };
    }
  }
  return { patternKey: "balanced", patternLabel: "Balanced" };
}