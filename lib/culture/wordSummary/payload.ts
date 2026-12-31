import type { TraitScores } from "../types";
import { getCiWordForSelection } from "../ciInventory";
import { nuanceOf } from "./flavors";
import { patternAnchorFor } from "./patternAnchors";
import type {
  Band,
  SectionScores,
  Shift,
  SummaryPayload,
  SurveyResult,
  Trait,
  Tier,
  WordsByScale,
} from "./types";

export const center = (s: SectionScores): number => (s.A + s.B + s.C + s.D) / 4;

export function bandOf(delta: number): Band {
  if (delta >= 1.5) return "strongHigh";
  if (delta >= 0.5) return "moderateHigh";
  if (delta > -0.5) return "balanced";
  if (delta > -1.5) return "moderateLow";
  return "strongLow";
}

export function shiftOf(diff: number): Shift {
  if (diff >= 2) return "majorUp";
  if (diff >= 1) return "mildUp";
  if (diff <= -2) return "majorDown";
  if (diff <= -1) return "mildDown";
  return "aligned";
}

/** Page 4 A–D shifts vs each section's own profile center (Round 4). */
export function centerRelativeShiftOf(delta: number): Shift {
  if (delta >= 1.5) return "majorUp";
  if (delta >= 0.75) return "mildUp";
  if (delta <= -1.5) return "majorDown";
  if (delta <= -0.75) return "mildDown";
  return "aligned";
}

export function energyShift(diff: number): "higher" | "steady" | "lower" {
  if (diff >= 6) return "higher";
  if (diff <= -6) return "lower";
  return "steady";
}

export function euTier(eu: number): Tier {
  if (eu <= 22) return "low";
  if (eu >= 45) return "high";
  return "moderate";
}

export function liTier(v: number): Tier {
  if (v <= 3) return "low";
  if (v >= 7) return "high";
  return "moderate";
}

const emptyWords = (): WordsByScale => ({ A: [], B: [], C: [], D: [], L: [], I: [], X: [] });

const norm = (w: string) => w.trim().toLowerCase();
const wordDiff = (a: string[], b: string[]) => {
  const s = new Set(b.map(norm));
  return a.filter((w) => !s.has(norm(w)));
};

export function wordsByScaleFromIds(wordIds: string[]): WordsByScale {
  const out = emptyWords();
  for (const id of wordIds) {
    const w = getCiWordForSelection(id);
    if (!w) continue;
    const label = w.label;
    const scale = w.scale;
    if (scale === "A" || scale === "B" || scale === "C" || scale === "D" || scale === "L" || scale === "I") {
      out[scale].push(label);
    } else {
      out.X.push(label);
    }
  }
  return out;
}

export function sectionScoresFromTrait(scores: TraitScores): SectionScores {
  return { A: scores.A, B: scores.B, C: scores.C, D: scores.D, L: scores.L, I: scores.I, eu: scores.EU };
}

export function surveyResultFrom(input: {
  profilePattern: string;
  traitScores: TraitScores;
  jobScores: TraitScores;
  section1WordIds: string[];
  section2WordIds: string[];
}): SurveyResult {
  return {
    profilePattern: input.profilePattern,
    s1: sectionScoresFromTrait(input.traitScores),
    s2: sectionScoresFromTrait(input.jobScores),
    s1Words: wordsByScaleFromIds(input.section1WordIds),
    s2Words: wordsByScaleFromIds(input.section2WordIds),
  };
}

export function buildSummaryPayload(r: SurveyResult): SummaryPayload {
  const c1 = center(r.s1);
  const c2 = center(r.s2);
  const traits = {} as SummaryPayload["traits"];
  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const s1w = r.s1Words[t] ?? [];
    const s2w = r.s2Words[t] ?? [];
    traits[t] = {
      band: bandOf(r.s1[t] - c1),
      centerDelta: r.s1[t] - c1,
      jobBand: bandOf(r.s2[t] - c2),
      ...(t === "C" ? { dotTier: liTier(r.s1.C) } : {}),
      shift: shiftOf(Math.round(r.s2[t] - r.s1[t])),
      relativeShift: centerRelativeShiftOf(r.s2[t] - c2 - (r.s1[t] - c1)),
      s1Words: s1w,
      s2Words: s2w,
      s2Added: wordDiff(s2w, s1w),
      s2Dropped: wordDiff(s1w, s2w),
      nuance: nuanceOf(s1w),
    };
  }
  const li = (k: "L" | "I") => ({
    tier: liTier(r.s1[k]),
    shift: shiftOf(Math.round(r.s2[k] - r.s1[k])),
    s1Words: r.s1Words[k] ?? [],
    s2Added: wordDiff(r.s2Words[k] ?? [], r.s1Words[k] ?? []),
    s2Dropped: wordDiff(r.s1Words[k] ?? [], r.s2Words[k] ?? []),
  });
  const deltas = (["A", "B", "C", "D"] as Trait[]).map((t) => Math.abs(r.s1[t] - c1));
  const allShifts: Shift[] = [
    ...(["A", "B", "C", "D"] as Trait[]).flatMap((t) => [traits[t].shift, traits[t].relativeShift]),
    shiftOf(Math.round(r.s2.L - r.s1.L)),
    shiftOf(Math.round(r.s2.I - r.s1.I)),
  ];
  const s1Count = (["A", "B", "C", "D", "L", "I"] as const).reduce((n, k) => n + (r.s1Words[k]?.length ?? 0), 0);
  const energy = energyShift(r.s2.eu - r.s1.eu);

  return {
    profilePattern: r.profilePattern,
    patternAnchor: patternAnchorFor(r.profilePattern),
    flatProfile: Math.max(...deltas) < 0.5,
    sparseWords: s1Count < 12,
    minimalJobShift: allShifts.every((s) => s === "aligned") && energy === "steady",
    s1: r.s1,
    s2: r.s2,
    traits,
    logic: li("L"),
    ingenuity: li("I"),
    energy: { tier: euTier(r.s1.eu), shift: energy },
    unscored: {
      s1: r.s1Words.X ?? [],
      s2Added: wordDiff(r.s2Words.X ?? [], r.s1Words.X ?? []),
      s2Dropped: wordDiff(r.s1Words.X ?? [], r.s1Words.X ?? []),
    },
  };
}