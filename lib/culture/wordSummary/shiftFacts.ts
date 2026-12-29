import { center } from "./payload";
import type { SectionScores, SurveyResult, Trait } from "./types";

/** Page 4 center-relative shift for A–D: (s2 − s2Center) − (s1 − s1Center). */
export const JOB_SHIFT_MENTION_THRESHOLD = 0.75;

export const PAGE3_PACE_DIRECTION_THRESHOLD = 0.5;

export type Direction3 = "higher" | "lower" | "neutral";

export type Page3TraitFact = {
  centerRelativeDelta: number;
  direction: Direction3;
};

export type Page4ShiftFact = {
  /** Center-relative for A–D; raw s2−s1 for L and I. */
  delta: number;
  direction: Direction3;
  mentionInJobSummary: boolean;
};

export type PsychometricGuide = {
  page3CenterRelative: Record<Trait, Page3TraitFact>;
  page4JobShifts: Record<Trait | "L" | "I", Page4ShiftFact>;
  section1WordCount: number;
  sparseWords: boolean;
};

function direction3(delta: number, threshold: number): Direction3 {
  if (delta >= threshold) return "higher";
  if (delta <= -threshold) return "lower";
  return "neutral";
}

export function page4DeltaAbcd(s1: SectionScores, s2: SectionScores, t: Trait): number {
  const c1 = center(s1);
  const c2 = center(s2);
  return s2[t] - c2 - (s1[t] - c1);
}

export function buildPsychometricGuide(r: SurveyResult): PsychometricGuide {
  const page3CenterRelative = {} as Record<Trait, Page3TraitFact>;
  const page4JobShifts = {} as Record<Trait | "L" | "I", Page4ShiftFact>;

  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const c1 = center(r.s1);
    const delta3 = r.s1[t] - c1;
    const th =
      t === "C" ? PAGE3_PACE_DIRECTION_THRESHOLD : JOB_SHIFT_MENTION_THRESHOLD;
    page3CenterRelative[t] = {
      centerRelativeDelta: Math.round(delta3 * 100) / 100,
      direction: direction3(delta3, th),
    };
    const delta4 = page4DeltaAbcd(r.s1, r.s2, t);
    page4JobShifts[t] = {
      delta: Math.round(delta4 * 100) / 100,
      direction: direction3(delta4, JOB_SHIFT_MENTION_THRESHOLD),
      mentionInJobSummary: Math.abs(delta4) >= JOB_SHIFT_MENTION_THRESHOLD,
    };
  }

  for (const k of ["L", "I"] as const) {
    const delta = r.s2[k] - r.s1[k];
    page4JobShifts[k] = {
      delta: Math.round(delta * 100) / 100,
      direction: direction3(delta, JOB_SHIFT_MENTION_THRESHOLD),
      mentionInJobSummary: Math.abs(delta) >= JOB_SHIFT_MENTION_THRESHOLD,
    };
  }

  const section1WordCount = (["A", "B", "C", "D", "L", "I"] as const).reduce(
    (n, key) => n + (r.s1Words[key]?.length ?? 0),
    0,
  );

  return {
    page3CenterRelative,
    page4JobShifts,
    section1WordCount,
    sparseWords: section1WordCount < 12,
  };
}

/** Exported for tests / QA scripts. */
export function page4DeltaAbcdForScores(
  s1: SectionScores,
  s2: SectionScores,
  t: Trait,
): number {
  return page4DeltaAbcd(s1, s2, t);
}