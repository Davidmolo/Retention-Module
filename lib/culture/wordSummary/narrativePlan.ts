import { bandOf, center, energyShift, euTier, liTier } from "./payload";
import { page4DeltaAbcd } from "./shiftFacts";
import { patternAnchorFor } from "./patternAnchors";
import { JOB_SHIFT_MENTION_THRESHOLD } from "./shiftFacts";
import type { Band, SectionScores, SurveyResult, Trait } from "./types";
import { themesForParagraph } from "./wordThemes";

export type PlanStrength = "strong" | "moderate" | "mild";

export type PlannedParagraph = {
  id: string;
  meaning: string;
  strength?: PlanStrength;
  themes?: string[];
  exampleWords?: string[];
  /** Page 4: natural style in plain words for contrast. */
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

/** Brief §3.2 paragraph order: autonomy → pace → social → detail. */
const PAGE3_TRAIT_ORDER: Trait[] = ["A", "C", "B", "D"];

const PAGE3_MEANINGS: Record<
  string,
  Record<"high" | "balanced" | "low", string>
> = {
  autonomy: {
    high: "Takes charge, decides independently, and pushes toward results.",
    balanced: "Can lead when needed and is equally comfortable supporting others.",
    low: "Cooperative and supportive, prefers shared decisions and clear direction.",
  },
  pace: {
    high: "Patient and steady, prefers a consistent pace and finishing one thing at a time.",
    balanced: "Can work quickly or steadily depending on what the task needs.",
    low: "Prefers a quick pace, variety, and moving on once a problem is solved.",
  },
  social: {
    high: "Outgoing and persuasive, builds rapport easily.",
    balanced: "Comfortable with people and also with focused, factual work.",
    low: "Reserved and task-focused, communicates in a factual, direct way.",
  },
  detail: {
    high: "Precise and careful, values clear procedures and follow-through.",
    balanced: "Follows procedures when accuracy matters and works flexibly otherwise.",
    low: "Big-picture and flexible, prefers loose structure and may hand off fine details.",
  },
};

const ENERGY_MEANINGS: Record<"low" | "moderate" | "high", string> = {
  high: "Strong stamina, can adapt and keep up that adjustment for long periods.",
  moderate: "Can stretch outside their comfort zone for short periods, but long adjustments wear on them.",
  low: "Limited flexibility, stays close to their natural style, and tires if asked to adjust for long.",
};

const LOGIC_MEANINGS: Record<"low" | "moderate" | "high", string> = {
  high: "Objective and fact-led, sets feelings aside to think clearly.",
  moderate: "Balances facts with people's feelings.",
  low: "Guided by feelings and sensitive to people's situations. Never call this balanced.",
};

const INGENUITY_MEANINGS: Record<"low" | "moderate" | "high", string> = {
  high: "Imaginative and inventive, drawn to new ideas.",
  moderate: "Open to new ideas and capable of creative thinking when encouraged.",
  low: "Practical and grounded, prefers proven methods.",
};

const JOB_SHIFT_MEANINGS: Record<
  string,
  Record<"up" | "down", string>
> = {
  autonomy: {
    up: "Feels the role requires them to be more assertive and self-directed.",
    down: "Feels the role requires them to hold back their drive to take charge and be more cooperative.",
  },
  social: {
    up: "Feels the role requires them to be more outgoing and persuasive.",
    down: "Feels the role requires them to communicate in a more factual, less persuasive way.",
  },
  pace: {
    up: "Feels the role requires a slower, steadier, more methodical pace.",
    down: "Feels the role requires a faster, more urgent pace.",
  },
  detail: {
    up: "Feels the role requires more attention to detail, accuracy, and procedure.",
    down: "Feels the role requires less focus on detail and rules and more flexibility.",
  },
  logic: {
    up: "Feels the role requires them to be more detached and objective.",
    down: "Feels the role requires more emotion and sensitivity to people.",
  },
  ingenuity: {
    up: "Feels the role requires more inventive thinking.",
    down: "Feels the role gives less room for their inventive thinking.",
  },
  energy: {
    up: "Feels the role requires more energy than they naturally use, which can become tiring.",
    down: "Feels the role calls for less energy than they naturally bring.",
  },
};

function strengthFromBand(band: Band): PlanStrength | undefined {
  if (band === "strongHigh" || band === "strongLow") return "strong";
  if (band === "moderateHigh" || band === "moderateLow") return "moderate";
  return undefined;
}

function positionFromBand(band: Band): "high" | "balanced" | "low" {
  if (band === "strongHigh" || band === "moderateHigh") return "high";
  if (band === "strongLow" || band === "moderateLow") return "low";
  return "balanced";
}

function page3Band(s1: SectionScores, t: Trait): Band {
  const delta = s1[t] - center(s1);
  return bandOf(delta);
}

function naturalMeaningForTopic(topic: string, survey: SurveyResult): string {
  const s1 = survey.s1;
  if (topic === "logic") {
    return LOGIC_MEANINGS[liTier(s1.L)];
  }
  if (topic === "ingenuity") {
    return INGENUITY_MEANINGS[liTier(s1.I)];
  }
  if (topic === "energy") {
    return ENERGY_MEANINGS[euTier(s1.eu)];
  }
  const t = Object.entries(TRAIT_TOPIC).find(([, id]) => id === topic)?.[0] as Trait | undefined;
  if (!t) return "";
  const pos = positionFromBand(page3Band(s1, t));
  return PAGE3_MEANINGS[topic][pos];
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

export function buildNarrativePlan(survey: SurveyResult): NarrativePlan {
  const sparseWords = scoredWordCount(survey) < 12;
  const traitsSummary: PlannedParagraph[] = [];

  for (const t of PAGE3_TRAIT_ORDER) {
    const topic = TRAIT_TOPIC[t];
    const band = page3Band(survey.s1, t);
    const pos = positionFromBand(band);
    const item: PlannedParagraph = {
      id: topic,
      meaning: PAGE3_MEANINGS[topic][pos],
      strength: strengthFromBand(band),
    };
    if (!sparseWords) {
      const tw = themesForParagraph({
        page: 3,
        topic,
        position: pos,
        strength: item.strength,
        survey,
      });
      if (tw.themes.length) {
        item.themes = tw.themes;
        item.exampleWords = tw.exampleWords;
      }
    }
    traitsSummary.push(item);
  }

  traitsSummary.push({
    id: "energy",
    meaning: ENERGY_MEANINGS[euTier(survey.s1.eu)],
  });

  const logicTier = liTier(survey.s1.L);
  const logicPara: PlannedParagraph = {
    id: "logic",
    meaning: LOGIC_MEANINGS[logicTier],
  };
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

  const anchor = patternAnchorFor(survey.profilePattern);
  traitsSummary.push({
    id: "overall",
    meaning: `${survey.profilePattern}: ${anchor.opening} Describe the kind of work and environment where this person does best, plus one trade-off a manager should know. ${anchor.closing}`,
  });

  const jobShifts: { id: string; absDelta: number; paragraph: PlannedParagraph }[] = [];

  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const topic = TRAIT_TOPIC[t];
    const delta = page4DeltaAbcd(survey.s1, survey.s2, t);
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    let meaning = JOB_SHIFT_MEANINGS[topic][dir];
    if (topic === "autonomy" && dir === "down" && positionFromBand(page3Band(survey.s1, "A")) === "high") {
      if (s2RelativeHigh(survey.s2, "A")) {
        meaning =
          "They temper their assertiveness somewhat, while still remaining strongly self-directed at work.";
      }
    }
    const para: PlannedParagraph = {
      id: topic,
      meaning,
      strength: shiftStrength(Math.abs(delta)),
      naturalMeaning: naturalMeaningForTopic(topic, survey),
    };
    if (!sparseWords) {
      const tw = themesForParagraph({
        page: 4,
        topic,
        shift: dir,
        survey,
      });
      if (tw.themes.length) {
        para.themes = tw.themes;
        para.exampleWords = tw.exampleWords;
      }
    }
    jobShifts.push({ id: topic, absDelta: Math.abs(delta), paragraph: para });
  }

  for (const topic of ["logic", "ingenuity"] as const) {
    const k = topic === "logic" ? "L" : "I";
    const delta = survey.s2[k] - survey.s1[k];
    if (Math.abs(delta) < JOB_SHIFT_MENTION_THRESHOLD) continue;
    const dir = delta > 0 ? "up" : "down";
    const para: PlannedParagraph = {
      id: topic,
      meaning: JOB_SHIFT_MEANINGS[topic][dir],
      strength: shiftStrength(Math.abs(delta)),
      naturalMeaning: naturalMeaningForTopic(topic, survey),
    };
    if (!sparseWords) {
      const tw = themesForParagraph({ page: 4, topic, shift: dir, survey });
      if (tw.themes.length) {
        para.themes = tw.themes;
        para.exampleWords = tw.exampleWords;
      }
    }
    jobShifts.push({ id: topic, absDelta: Math.abs(delta), paragraph: para });
  }

  const euShift = energyShift(survey.s2.eu - survey.s1.eu);
  if (euShift !== "steady") {
    const dir = euShift === "higher" ? "up" : "down";
    jobShifts.push({
      id: "energy",
      absDelta: Math.abs(survey.s2.eu - survey.s1.eu),
      paragraph: {
        id: "energy",
        meaning: JOB_SHIFT_MEANINGS.energy[dir],
        strength: shiftStrength(Math.abs(survey.s2.eu - survey.s1.eu)),
        naturalMeaning: naturalMeaningForTopic("energy", survey),
      },
    });
  }

  jobShifts.sort((a, b) => b.absDelta - a.absDelta);

  const jobBehaviorSummary: PlannedParagraph[] = jobShifts.map((j) => j.paragraph);

  if (jobBehaviorSummary.length === 0) {
    jobBehaviorSummary.push({
      id: "overall",
      meaning:
        "They feel their natural style already fits what the role asks, without major adjustments.",
    });
  } else {
    jobBehaviorSummary.push({
      id: "overall",
      meaning:
        "Explain what these perceived job adjustments may mean for this person's comfort, stamina, and morale in the role. Do not introduce any new trait changes beyond the shifts already described.",
    });
  }

  return { profilePattern: survey.profilePattern, traitsSummary, jobBehaviorSummary, sparseWords };
}

/** Compact labels for benchmark tests (Mantas V11 §7.1). */
export function planLabelsForTests(survey: SurveyResult): {
  page3: string[];
  page4: string[];
} {
  const plan = buildNarrativePlan(survey);
  const page3 = plan.traitsSummary
    .filter((p) => p.id !== "overall")
    .map((p) => {
      const topic = p.id === "energy" || p.id === "logic" || p.id === "ingenuity"
        ? `${p.id} ${inferTierFromMeaning(p.meaning, p.id)}`
        : `${p.id} ${p.strength ?? "balanced"} ${inferPositionFromMeaning(p.id, p.meaning)}`;
      return topic.replace(/^\w/, (c) => c.toUpperCase());
    });
  const page4 = plan.jobBehaviorSummary
    .filter((p) => p.id !== "overall")
    .map((p) => `${p.id} ${inferShiftDir(p.meaning)}`);
  return { page3, page4 };
}

function inferTierFromMeaning(meaning: string, id: string): string {
  const keys = id === "logic" ? LOGIC_MEANINGS : id === "ingenuity" ? INGENUITY_MEANINGS : ENERGY_MEANINGS;
  for (const tier of ["high", "moderate", "low"] as const) {
    if (keys[tier] === meaning) return tier;
  }
  return "?";
}

function inferPositionFromMeaning(topic: string, meaning: string): string {
  const row = PAGE3_MEANINGS[topic];
  if (!row) return "?";
  for (const pos of ["high", "balanced", "low"] as const) {
    if (row[pos] === meaning) return pos.replace("high", "high").replace("low", "low");
  }
  return "custom";
}

function inferShiftDir(meaning: string): string {
  if (meaning.includes("temper their assertiveness")) return "down (still high)";
  for (const [topic, dirs] of Object.entries(JOB_SHIFT_MEANINGS)) {
    if (dirs.up === meaning) return "up";
    if (dirs.down === meaning) return "down";
  }
  return "?";
}