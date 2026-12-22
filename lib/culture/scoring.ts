import {
  TRAIT_AXES,
  type IdealProfile,
  type TraitAxis,
  type TraitScores,
} from "./types";
import { scoreCiSession, matchPercentCi } from "./ciEngine";
import { ciInventoryEnabled, getCiInventory } from "./ciInventory";
import { assignCiStylePattern } from "./ciPatterns";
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

export function assignPattern(
  traitScores: TraitScores,
  jobScores: TraitScores,
  avoidant: boolean,
): { patternKey: string; patternLabel: string } {
  return assignCiStylePattern(traitScores, jobScores, avoidant);
}

export type SurveyScoreResult = {
  traitScores: TraitScores;
  jobScores: TraitScores;
  patternKey: string;
  patternLabel: string;
  jobPatternKey?: string;
  jobPatternLabel?: string;
  avoidant: boolean;
  traitArrow?: number;
  jobArrow?: number;
};

function useCiCentileScoring(): boolean {
  return getCiInventory() != null;
}

export function scoreSurveySections(
  section1WordIds: string[],
  section2WordIds: string[],
): SurveyScoreResult {
  if (useCiCentileScoring()) {
    const r = scoreCiSession(section1WordIds, section2WordIds);
    return {
      traitScores: r.trait.scores,
      jobScores: r.job.scores,
      patternKey: r.patternKey,
      patternLabel: r.patternLabel,
      jobPatternKey: r.jobPatternKey,
      jobPatternLabel: r.jobPatternLabel,
      avoidant: r.avoidant,
      traitArrow: r.trait.arrow,
      jobArrow: r.job.arrow,
    };
  }

  if (ciInventoryEnabled()) {
    throw new Error(
      "culture: ci-inventory.json is present but failed to load; A–D/I require centile scoring",
    );
  }
  const trait = scoreSelectedWords(section1WordIds);
  const job = scoreSelectedWords(section2WordIds);
  const pattern = assignPattern(trait.scores, job.scores, trait.avoidant);
  return {
    traitScores: trait.scores,
    jobScores: job.scores,
    patternKey: pattern.patternKey,
    patternLabel: pattern.patternLabel,
    avoidant: trait.avoidant,
  };
}

export function matchPercentForIdeal(
  trait: TraitScores,
  job: TraitScores,
  ideal: IdealProfile,
): number {
  if (useCiCentileScoring()) return matchPercentCi(trait, job, ideal);
  return matchPercent(trait, job, ideal);
}