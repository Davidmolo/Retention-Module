import { readFileSync, existsSync } from "fs";
import path from "path";
import { TRAIT_AXES, type TraitAxis, type TraitScores } from "./types";

export type CiPatternCentroid = {
  key: string;
  label: string;
  centroid: Record<TraitAxis, number>;
};

let cache: CiPatternCentroid[] | null = null;

function centroidsPath(): string {
  if (process.env.CULTURE_PATTERN_CENTROIDS_PATH?.trim()) {
    return process.env.CULTURE_PATTERN_CENTROIDS_PATH.trim();
  }
  return path.join(process.cwd(), "data", "culture", "ci-pattern-centroids.json");
}

export function getCiPatternCentroids(): CiPatternCentroid[] {
  if (cache) return cache;
  const file = centroidsPath();
  if (!existsSync(file)) {
    cache = [];
    return cache;
  }
  const raw = JSON.parse(readFileSync(file, "utf8")) as { patterns?: CiPatternCentroid[] };
  cache = raw.patterns?.length ? raw.patterns : [];
  return cache;
}

function blendScores(
  trait: TraitScores,
  job: TraitScores,
  traitWeight: number,
  jobWeight: number,
): Record<TraitAxis, number> {
  const out = {} as Record<TraitAxis, number>;
  for (const axis of TRAIT_AXES) {
    out[axis] = trait[axis] * traitWeight + job[axis] * jobWeight;
  }
  return out;
}

function axisDistance(a: Record<TraitAxis, number>, b: Record<TraitAxis, number>): number {
  let sum = 0;
  for (const axis of TRAIT_AXES) {
    const d = a[axis] - b[axis];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

/** Map trait + job behavior scores to a Culture Index–style pattern label. */
export function assignCiStylePattern(
  traitScores: TraitScores,
  jobScores: TraitScores,
  avoidant: boolean,
): { patternKey: string; patternLabel: string } {
  if (avoidant) {
    return { patternKey: "avoidant", patternLabel: "Avoidant" };
  }

  const patterns = getCiPatternCentroids();
  if (patterns.length === 0) {
    return { patternKey: "balanced", patternLabel: "Balanced" };
  }

  const blend = blendScores(traitScores, jobScores, 0.55, 0.45);
  let best = patterns[0]!;
  let bestD = Infinity;
  for (const p of patterns) {
    const d = axisDistance(blend, p.centroid);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { patternKey: best.key, patternLabel: best.label };
}