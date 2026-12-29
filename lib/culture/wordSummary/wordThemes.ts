import { nuanceOf } from "./flavors";
import type { PlanStrength } from "./narrativePlan";
import type { SurveyResult, Tier } from "./types";

/** V12 §4.8 — behavior descriptions (Grok must rephrase; not copy verbatim every time). */
const TAG_THEMES: Record<string, string> = {
  riskTaking: "willing to take risks",
  authority: "comfortable directing others",
  conviction: "holds firm convictions",
  selfDirected: "confident and self-reliant",
  drive: "keeps pushing until the goal is reached",
  confidence: "confident and self-reliant",
  outgoing: "enjoys being around groups of people",
  warm: "warm and easy to like",
  supportive: "attentive to and supportive of others",
  patient: "patient and unhurried",
  steady: "steady and predictable",
  calm: "calm and even-tempered",
  restless: "prefers variety and change",
  impulsive: "acts quickly on impulse",
  precise: "precise and exacting",
  thorough: "thorough and careful",
  orderly: "organized and orderly",
  imaginative: "enjoys inventing and trying new ideas",
  analytical: "analytical and well informed",
  curious: "curious and perceptive",
  attuned: "attentive to others",
  formal: "respects rules and discipline",
  ruleBound: "respects rules and discipline",
  compliant: "respects rules and discipline",
  traditional: "prefers established, traditional ways",
  cautious: "careful about risk and resources",
  careful: "thorough and careful",
};

const UNSCORED_MAP: Record<string, string[]> = {
  decisive: ["autonomy"],
  dogmatic: ["autonomy"],
  individualistic: ["autonomy"],
  loquacious: ["social"],
  polished: ["social"],
  lingering: ["pace"],
  nonchalant: ["pace"],
  unconcerned: ["pace"],
  impulsive: ["pace"],
  fastidious: ["detail"],
  pedantic: ["detail"],
  diligent: ["detail"],
  prudent: ["detail"],
  observant: ["ingenuity"],
  resourceful: ["ingenuity"],
  idealistic: ["ingenuity"],
  pessimistic: ["logic"],
};

const BANNED = /\b(frail|gullible|nit picky|nit-picky)\b/i;

const LOGIC_SOFTEN: Record<string, string> = {
  confused: "can feel unsettled when things are unclear",
  perplexed: "can feel unsettled when things are unclear",
  cynical: "tends to be skeptical",
};

type ThemeInput = {
  page: 3 | 4;
  topic: string;
  survey: SurveyResult;
  position?: "high" | "balanced" | "low";
  strength?: PlanStrength;
  shift?: "up" | "down";
  logicTier?: Tier;
  ingenuityTier?: Tier;
};

function norm(w: string): string {
  return w.trim().toLowerCase();
}

function traitKey(topic: string): "A" | "B" | "C" | "D" | "L" | "I" | null {
  if (topic === "autonomy") return "A";
  if (topic === "social") return "B";
  if (topic === "pace") return "C";
  if (topic === "detail") return "D";
  if (topic === "logic") return "L";
  if (topic === "ingenuity") return "I";
  return null;
}

function wordsForPage3(input: ThemeInput): string[] {
  const { topic, survey, position } = input;
  if (topic === "energy") return [];
  if (topic === "logic") {
    const tier = input.logicTier ?? (position === "low" ? "low" : "moderate");
    return tier === "low" ? survey.s1Words.L : [];
  }
  if (topic === "ingenuity") {
    const tier = input.ingenuityTier ?? (position === "low" ? "low" : "high");
    return tier === "low" ? [] : survey.s1Words.I;
  }
  if (position !== "high") return [];
  const k = traitKey(topic);
  return k ? survey.s1Words[k] : [];
}

function s2Added(survey: SurveyResult, k: "A" | "B" | "C" | "D" | "L" | "I"): string[] {
  const s1 = new Set(survey.s1Words[k].map(norm));
  return survey.s2Words[k].filter((w) => !s1.has(norm(w)));
}

function wordsForPage4(input: ThemeInput): string[] {
  const { topic, shift, survey } = input;
  const k = traitKey(topic);
  if (!k) return [];
  if (topic === "logic" && shift === "down") return s2Added(survey, "L");
  if (shift === "up" && topic !== "energy" && topic !== "logic") return s2Added(survey, k);
  return [];
}

function extraUnscored(survey: SurveyResult, topic: string, ingenuityTier?: Tier): string[] {
  return survey.s1Words.X.filter((w) => {
    const key = norm(w);
    if (key === "observant" && topic === "ingenuity") {
      return ingenuityTier === "moderate" || ingenuityTier === "high";
    }
    return UNSCORED_MAP[key]?.includes(topic) ?? false;
  });
}

function pickThemes(words: string[]): { themes: string[]; exampleWords: string[] } {
  const clean = words.filter((w) => !BANNED.test(w));
  const themeCounts = new Map<string, number>();
  const themeWords = new Map<string, string[]>();

  for (const w of clean) {
    const soft = LOGIC_SOFTEN[norm(w)];
    if (soft) {
      themeCounts.set(soft, (themeCounts.get(soft) ?? 0) + 1);
      const list = themeWords.get(soft) ?? [];
      list.push(w);
      themeWords.set(soft, list);
    }
    for (const tag of nuanceOf([w])) {
      const theme = TAG_THEMES[tag];
      if (!theme) continue;
      themeCounts.set(theme, (themeCounts.get(theme) ?? 0) + 1);
      const list = themeWords.get(theme) ?? [];
      list.push(w);
      themeWords.set(theme, list);
    }
  }

  const ingenuityFirst = (a: string, b: string) => {
    const rank = (t: string) =>
      t.includes("invent") || t.includes("curious") ? 0 : t.includes("analytical") ? 2 : 1;
    return rank(a) - rank(b);
  };
  const top = [...themeCounts.entries()]
    .sort((a, b) => b[1] - a[1] || ingenuityFirst(a[0], b[0]))
    .slice(0, 2);
  const themes = top.map(([t]) => t);
  const exampleWords = themes.flatMap((t) => (themeWords.get(t) ?? []).slice(0, 2)).slice(0, 4);
  return { themes, exampleWords };
}

export function themesForParagraph(input: ThemeInput): { themes: string[]; exampleWords: string[] } {
  const raw =
    input.page === 3
      ? [
          ...wordsForPage3(input),
          ...extraUnscored(input.survey, input.topic, input.ingenuityTier),
        ]
      : wordsForPage4(input);
  if (!raw.length) return { themes: [], exampleWords: [] };
  return pickThemes(raw);
}