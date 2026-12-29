import { center, energyShift, euTier, liTier } from "./payload";
import { page4DeltaAbcd } from "./shiftFacts";
import { JOB_SHIFT_MENTION_THRESHOLD } from "./shiftFacts";
import type { SectionScores, SurveyResult, Trait } from "./types";
import { themesForParagraph } from "./wordThemes";
import {
  AUTONOMY_DOWN_STILL_HIGH,
  ENERGY_MEANINGS,
  ENERGY_SHIFT_DOWN,
  ENERGY_SHIFT_UP,
  INGENUITY_MEANINGS,
  LOGIC_MEANINGS,
  PAGE3_ABCD,
  jobShiftMeaning,
} from "./narrativePlanMeanings";
import { page3Band, page3Level, positionFromBand } from "./narrativePlanBands";
import { jobOverallMeaning, traitsOverallMeaning } from "./planOverall";

export type PlanStrength = "strong" | "moderate" | "mild";

export type PlannedParagraph = {
  id: string;
  meaning: string;
  /** Internal only — not sent to Grok (V12 §3.1). */
  strength?: PlanStrength;
  themes?: string[];
  exampleWords?: string[];
  naturalMeaning?: string;
};

export type NarrativePlan = {
  profilePattern: string;
  traitsSummary: PlannedParagraph[];
  jobBehaviorSummary: PlannedParagraph[];
  sparseWords: boolean;
};

const TRAIT_TOPIC: Record<Trait, string> = {
  A: "autonomy",
  B: "social",
  C: "pace",
  D: "detail",
};

const PAGE3_TRAIT_ORDER: Trait[] = ["A", "C", "B", "D"];

function shiftIntensity(absDelta: number): "somewhat" | "considerably" {
  return absDelta >= 2 ? "considerably" : "somewhat";
}

function shiftStrength(absDelta: number): PlanStrength {
  return absDelta >= 2 ? "strong" : "mild";
}

function s2RelativeHigh(s2: SectionScores, t: Trait): boolean {
  return s2[t] - center(s2) >= 0.5;
}

function scoredWordCount(survey: SurveyResult): number {
  const scales = ["A", "B", "C", "D", "L", "I"] as const;
  return scales.reduce((n, k) => n + (survey.s1Words[k]?.length ?? 0), 0);
}

function naturalClause(natural: string): string {
  const short = natural.replace(/\.$/, "").trim();
  return ` They are naturally ${short.charAt(0).toLowerCase()}${short.slice(1)}.`;
}

function naturalMeaningForTopic(topic: string, survey: SurveyResult): string {
  const s1 = survey.s1;
  if (topic === "logic") return LOGIC_MEANINGS[liTier(s1.L)];
  if (topic === "ingenuity") return INGENUITY_MEANINGS[liTier(s1.I)];
  if (topic === "energy") return ENERGY_MEANINGS[euTier(s1.eu)];
  const t = Object.entries(TRAIT_TOPIC).find(([, id]) => id === topic)?.[0] as Trait | undefined;
  if (!t) return "";
  const key = TRAIT_TOPIC[t] as keyof typeof PAGE3_ABCD;
  return PAGE3_ABCD[key][page3Level(page3Band(s1, t))];
}

function page3Meaning(topic: keyof typeof PAGE3_ABCD, survey: SurveyResult): string {
  const t = Object.entries(TRAIT_TOPIC).find(([, id]) => id === topic)?.[0] as Trait;
  const band = page3Band(survey.s1, t);
  return PAGE3_ABCD[topic][page3Level(band)];
}

export function buildNarrativePlan(survey: SurveyResult): NarrativePlan {
  const sparseWords = scoredWordCount(survey) < 12;
  const traitsSummary: PlannedParagraph[] = [];

  for (const t of PAGE3_TRAIT_ORDER) {
    const topic = TRAIT_TOPIC[t] as keyof typeof PAGE3_ABCD;
    const band = page3Band(survey.s1, t);
    const item: PlannedParagraph = {
      id: topic,
      meaning: page3Meaning(topic, survey),
      strength:
        band === "strongHigh" || band === "strongLow"
          ? "strong"
          : band === "moderateHigh" || band === "moderateLow"
            ? "moderate"
            : undefined,
    };
    if (!sparseWords) {
      const pos = positionFromBand(band);
      const tw = themesForParagraph({
        page: 3,
        topic,
        position: pos,
        survey,
        ingenuityTier: topic === "ingenuity" ? liTier(survey.s1.I) : undefined,
        logicTier: topic === "logic" ? liTier(survey.s1.L) : undefined,
      });
      if (tw.themes.length) {
        item.themes = tw.themes;
        item.exampleWords = tw.exampleWords;
      }
    }
    traitsSummary.push(item);
  }

  traitsSummary.push({ id: "energy", meaning: ENERGY_MEANINGS[euTier(survey.s1.eu)] });

  const logicTier = liTier(survey.s1.L);
  const logicPara: PlannedParagraph = { id: "logic", meaning: LOGIC_MEANINGS[logicTier] };
  if (!sparseWords && logicTier === "low") {
    const tw = themesForParagraph({ page: 3, topic: "logic", logicTier, survey });
    if (tw.themes.length) {
      logicPara.themes = tw.themes;
      logicPara.exampleWords = tw.exampleWords;
    }
  }
  traitsSummary.push(logicPara);

  const ingenuityTier = liTier(survey.s1.I);
  const ingenuityPara: PlannedParagraph = {
    id: "ingenuity",
    meaning: INGENUITY_MEANINGS[ingenuityTier],
  };
  if (!sparseWords && ingenuityTier !== "low") {
    const tw = themesForParagraph({ page: 3, topic: "ingenuity", ingenuityTier, survey });
    if (tw.themes.length) {
      ingenuityPara.themes = tw.themes;
      ingenuityPara.exampleWords = tw.exampleWords;
    }
  }
  traitsSummary.push(ingenuityPara);

  traitsSummary.push({ id: "overall", meaning: traitsOverallMeaning(survey) });

  const traitShifts: { absDelta: number; paragraph: PlannedParagraph }[] = [];
  let energyParagraph: PlannedParagraph | null = null;

  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const topic = TRAIT_TOPIC[t];
    const delta = page4DeltaAbcd(survey.s1, survey.s2, t);
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    const abs = Math.abs(delta);
    const natural = naturalMeaningForTopic(topic, survey);
    let meaning = jobShiftMeaning(topic, dir, shiftIntensity(abs));
    if (topic === "autonomy" && dir === "down" && positionFromBand(page3Band(survey.s1, "A")) === "high") {
      if (s2RelativeHigh(survey.s2, "A")) meaning = AUTONOMY_DOWN_STILL_HIGH;
    }
    meaning += naturalClause(natural);
    const para: PlannedParagraph = {
      id: topic,
      meaning,
      strength: shiftStrength(abs),
      naturalMeaning: natural,
    };
    if (!sparseWords) {
      const tw = themesForParagraph({ page: 4, topic, shift: dir, survey });
      if (tw.themes.length) {
        para.themes = tw.themes;
        para.exampleWords = tw.exampleWords;
      }
    }
    traitShifts.push({ absDelta: abs, paragraph: para });
  }

  for (const topic of ["logic", "ingenuity"] as const) {
    const k = topic === "logic" ? "L" : "I";
    const delta = survey.s2[k] - survey.s1[k];
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    const abs = Math.abs(delta);
    const natural = naturalMeaningForTopic(topic, survey);
    let meaning = jobShiftMeaning(topic, dir, shiftIntensity(abs)) + naturalClause(natural);
    const para: PlannedParagraph = {
      id: topic,
      meaning,
      strength: shiftStrength(abs),
      naturalMeaning: natural,
    };
    if (!sparseWords) {
      const tw = themesForParagraph({ page: 4, topic, shift: dir, survey });
      if (tw.themes.length) {
        para.themes = tw.themes;
        para.exampleWords = tw.exampleWords;
      }
    }
    traitShifts.push({ absDelta: abs, paragraph: para });
  }

  const euShift = energyShift(survey.s2.eu - survey.s1.eu);
  if (euShift !== "steady") {
    energyParagraph = {
      id: "energy",
      meaning: euShift === "higher" ? ENERGY_SHIFT_UP : ENERGY_SHIFT_DOWN,
      strength: shiftStrength(Math.abs(survey.s2.eu - survey.s1.eu)),
      naturalMeaning: naturalMeaningForTopic("energy", survey),
    };
  }

  traitShifts.sort((a, b) => b.absDelta - a.absDelta);
  const shiftParas = traitShifts.map((j) => j.paragraph);
  const jobBehaviorSummary: PlannedParagraph[] = [...shiftParas];
  if (energyParagraph) jobBehaviorSummary.push(energyParagraph);

  if (jobBehaviorSummary.length === 0) {
    jobBehaviorSummary.push({
      id: "overall",
      meaning: "They feel their natural style already fits what the role asks, without major adjustments.",
    });
  } else {
    jobBehaviorSummary.push({
      id: "overall",
      meaning: jobOverallMeaning(jobBehaviorSummary, survey),
    });
  }

  return { profilePattern: survey.profilePattern, traitsSummary, jobBehaviorSummary, sparseWords };
}

/** Plain fallback text for one planned paragraph (V12 §2.3). */
export function fallbackTextForPlanParagraph(p: PlannedParagraph): string {
  const m = p.meaning.trim();
  if (p.id === "overall") return m;
  if (m.length < 120) {
    return `This person ${m.charAt(0).toLowerCase()}${m.slice(1)}`.replace(/\s+/g, " ");
  }
  return m;
}

export { page3Band, positionFromBand } from "./narrativePlanBands";