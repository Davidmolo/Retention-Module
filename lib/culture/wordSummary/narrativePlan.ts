import { center, energyShift, euTier, liTier } from "./payload";
import { page4DeltaAbcd } from "./shiftFacts";
import { JOB_SHIFT_MENTION_THRESHOLD } from "./shiftFacts";
import type { SectionScores, SummaryPayload, SurveyResult, Trait } from "./types";
import { fallbackJobParagraphById } from "./fallbackJob";
import { fallbackTraitParagraphById } from "./fallbackTraits";
import { meaningAlreadyContainsSupporting } from "./planGrammar";
import { weavePage3Themes, weavePage4Themes } from "./themeMap";
import { themesForParagraph } from "./wordThemes";
import { page3Supporting, page4Supporting } from "./planSupportingPoints";
import { assignOpeningStyles, openingStyleForParagraph } from "./planOpeningStyles";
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
import { jobOverallMeaning, traitsOverallMeaning, type JobShiftMeta } from "./planOverall";

export type PlanStrength = "strong" | "moderate" | "mild";

export type PlannedParagraph = {
  id: string;
  meaning: string;
  /** Internal only — not sent to Grok (V12 §3.1). */
  strength?: PlanStrength;
  /** Internal only — not sent to Grok. */
  themes?: string[];
  /** Grok instruction (V15 §2). */
  openingStyle?: import("./planOpeningStyles").OpeningStyle;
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

function applyPage3Content(
  item: PlannedParagraph,
  base: string,
  tw: { themes: string[] },
  topic: string,
  trait: Trait,
  survey: SurveyResult,
  sparse: boolean,
): void {
  if (!sparse && tw.themes.length) {
    item.meaning = weavePage3Themes(base, tw.themes);
    item.themes = tw.themes;
  } else {
    const extra = page3Supporting(topic, survey.s1, trait);
    if (extra && !meaningAlreadyContainsSupporting(base, extra)) {
      item.meaning = `${base.trim()} ${extra}`.trim();
    } else {
      item.meaning = base.trim();
    }
  }
  if (topic === "social" || topic === "ingenuity") {
    const extra = page3Supporting(topic, survey.s1, trait);
    if (
      extra &&
      (extra.startsWith("Comfortable working independently") || extra.startsWith("Prefers improving")) &&
      !item.meaning.toLowerCase().includes(extra.replace(/\.$/, "").toLowerCase()) &&
      !(extra.startsWith("Prefers improving") && /improving what already works/i.test(item.meaning))
    ) {
      item.meaning = `${item.meaning.trim()} ${extra}`.trim();
    }
  }
}

function applyPage4Content(
  item: PlannedParagraph,
  base: string,
  tw: { themes: string[] },
  topic: string,
  dir: "up" | "down",
  sparse: boolean,
  leadIndex: number,
): void {
  if (!sparse && tw.themes.length) {
    item.meaning = weavePage4Themes(base, tw.themes, leadIndex);
    item.themes = tw.themes;
  } else {
    const hint = page4Supporting(topic, dir);
    const core = base.trim().replace(/\.$/, "");
    item.meaning = hint ? `${core}; ${hint}.` : core.endsWith(".") ? core : `${core}.`;
  }
}

function page3Meaning(topic: keyof typeof PAGE3_ABCD, survey: SurveyResult): string {
  const t = Object.entries(TRAIT_TOPIC).find(([, id]) => id === topic)?.[0] as Trait;
  const band = page3Band(survey.s1, t);
  return PAGE3_ABCD[topic][page3Level(band)];
}

export function buildNarrativePlan(survey: SurveyResult): NarrativePlan {
  const sparseWords = scoredWordCount(survey) < 12;
  const traitsSummary: PlannedParagraph[] = [];

  let page3Index = 0;
  for (const t of PAGE3_TRAIT_ORDER) {
    const topic = TRAIT_TOPIC[t] as keyof typeof PAGE3_ABCD;
    const band = page3Band(survey.s1, t);
    const base = page3Meaning(topic, survey);
    const item: PlannedParagraph = {
      id: topic,
      meaning: base,
      strength:
        band === "strongHigh" || band === "strongLow"
          ? "strong"
          : band === "moderateHigh" || band === "moderateLow"
            ? "moderate"
            : undefined,
      openingStyle: openingStyleForParagraph(page3Index, topic),
    };
    page3Index += 1;
    const pos = positionFromBand(band);
    const tw = themesForParagraph({
      page: 3,
      topic,
      position: pos,
      survey,
      ingenuityTier: topic === "ingenuity" ? liTier(survey.s1.I) : undefined,
      logicTier: topic === "logic" ? liTier(survey.s1.L) : undefined,
    });
    applyPage3Content(item, base, tw, topic, t, survey, sparseWords);
    traitsSummary.push(item);
  }

  const energyBase = ENERGY_MEANINGS[euTier(survey.s1.eu)];
  traitsSummary.push({
    id: "energy",
    meaning: `${energyBase.trim()} ${page3Supporting("energy", survey.s1, "A") ?? ""}`.trim(),
    openingStyle: openingStyleForParagraph(page3Index++, "energy"),
  });

  const logicTier = liTier(survey.s1.L);
  const logicPara: PlannedParagraph = {
    id: "logic",
    meaning: LOGIC_MEANINGS[logicTier],
    openingStyle: openingStyleForParagraph(page3Index++, "logic"),
  };
  const twLogic = themesForParagraph({ page: 3, topic: "logic", logicTier, survey });
  applyPage3Content(logicPara, logicPara.meaning, twLogic, "logic", "L", survey, sparseWords);
  traitsSummary.push(logicPara);

  const ingenuityTier = liTier(survey.s1.I);
  const ingenuityPara: PlannedParagraph = {
    id: "ingenuity",
    meaning: INGENUITY_MEANINGS[ingenuityTier],
    openingStyle: openingStyleForParagraph(page3Index++, "ingenuity"),
  };
  const twIng = themesForParagraph({
    page: 3,
    topic: "ingenuity",
    ingenuityTier,
    survey,
  });
  applyPage3Content(ingenuityPara, ingenuityPara.meaning, twIng, "ingenuity", "I", survey, sparseWords);
  traitsSummary.push(ingenuityPara);

  traitsSummary.push({
    id: "overall",
    meaning: traitsOverallMeaning(survey),
    openingStyle: openingStyleForParagraph(page3Index, "overall"),
  });

  const traitShifts: JobShiftMeta[] = [];
  let energyParagraph: PlannedParagraph | null = null;
  let jobIndex = 0;

  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const topic = TRAIT_TOPIC[t];
    const delta = page4DeltaAbcd(survey.s1, survey.s2, t);
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    const abs = Math.abs(delta);
    let meaning = jobShiftMeaning(topic, dir, shiftIntensity(abs));
    if (topic === "autonomy" && dir === "down" && positionFromBand(page3Band(survey.s1, "A")) === "high") {
      if (s2RelativeHigh(survey.s2, "A")) meaning = AUTONOMY_DOWN_STILL_HIGH;
    }
    const para: PlannedParagraph = {
      id: topic,
      meaning,
      strength: shiftStrength(abs),
      openingStyle: openingStyleForParagraph(jobIndex++, topic),
    };
    if (meaning === AUTONOMY_DOWN_STILL_HIGH) para.strength = "strong";
    const tw = themesForParagraph({ page: 4, topic, shift: dir, survey });
    applyPage4Content(para, meaning, tw, topic, dir, sparseWords, jobIndex++);
    traitShifts.push({ absDelta: abs, paragraph: para, dir });
  }

  for (const topic of ["logic", "ingenuity"] as const) {
    const k = topic === "logic" ? "L" : "I";
    const delta = survey.s2[k] - survey.s1[k];
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    const abs = Math.abs(delta);
    const meaning = jobShiftMeaning(topic, dir, shiftIntensity(abs));
    const para: PlannedParagraph = {
      id: topic,
      meaning,
      strength: shiftStrength(abs),
      openingStyle: openingStyleForParagraph(jobIndex++, topic),
    };
    const tw = themesForParagraph({ page: 4, topic, shift: dir, survey });
    applyPage4Content(para, meaning, tw, topic, dir, sparseWords, jobIndex++);
    traitShifts.push({ absDelta: abs, paragraph: para, dir });
  }

  const euShift = energyShift(survey.s2.eu - survey.s1.eu);
  if (euShift !== "steady") {
    const dir = euShift === "higher" ? "up" : "down";
    const base = euShift === "higher" ? ENERGY_SHIFT_UP : ENERGY_SHIFT_DOWN;
    const hint = page4Supporting("energy", dir);
    const skipHint =
      dir === "down" && /they use less drive than they naturally bring/i.test(base);
    const energyMeaning =
      hint && !skipHint ? `${base.trim().replace(/\.$/, "")}; ${hint}.` : base.trim();
  energyParagraph = {
      id: "energy",
      meaning: energyMeaning,
      strength: shiftStrength(Math.abs(survey.s2.eu - survey.s1.eu)),
      openingStyle: openingStyleForParagraph(jobIndex++, "energy"),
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
      meaning: jobOverallMeaning(traitShifts),
      openingStyle: openingStyleForParagraph(jobIndex, "overall"),
    });
  }

  assignOpeningStyles(traitsSummary, 3);
  assignOpeningStyles(jobBehaviorSummary, 4);
  return { profilePattern: survey.profilePattern, traitsSummary, jobBehaviorSummary, sparseWords };
}

const TRAIT_IDS = new Set([
  "autonomy",
  "pace",
  "social",
  "detail",
  "energy",
  "logic",
  "ingenuity",
  "overall",
]);

/** Fallback text for one planned paragraph (V12 §2.3.1). */
export function fallbackTextForPlanParagraph(
  p: PlannedParagraph,
  payload?: SummaryPayload,
  section: "traitsSummary" | "jobBehaviorSummary" = "traitsSummary",
): string {
  if (p.id === "overall" && section === "jobBehaviorSummary") return p.meaning.trim();
  if (payload && section === "traitsSummary" && TRAIT_IDS.has(p.id)) {
    return fallbackTraitParagraphById(p.id, payload);
  }
  if (payload && section === "jobBehaviorSummary") {
    return fallbackJobParagraphById(p.id, payload, p.meaning);
  }
  const m = p.meaning.trim();
  if (m.length < 120) {
    return `This person ${m.charAt(0).toLowerCase()}${m.slice(1)}`.replace(/\s+/g, " ");
  }
  return m;
}

export { page3Band, positionFromBand } from "./narrativePlanBands";