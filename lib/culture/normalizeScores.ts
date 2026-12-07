import { TRAIT_AXES, type TraitScores } from "./types";

export function normalizeTraitScores(raw: unknown): TraitScores | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const scores = {} as TraitScores;
  for (const axis of TRAIT_AXES) {
    const n = Number(o[axis]);
    if (Number.isNaN(n)) return null;
    scores[axis] = n;
  }
  const eu = Number(o.EU);
  if (Number.isNaN(eu)) return null;
  scores.EU = eu;
  return scores;
}