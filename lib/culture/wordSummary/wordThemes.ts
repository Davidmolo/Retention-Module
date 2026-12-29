import { nuanceOf } from "./flavors";
import type { PlanStrength } from "./narrativePlan";
import type { SurveyResult, Tier } from "./types";

const TAG_THEMES: Record<string, string> = {
  riskTaking: "willing to take risks",
  authority: "comfort taking the lead",
  conviction: "firm convictions",
  selfDirected: "self-reliant",
  drive: "ambitious drive",
  confidence: "quiet confidence",
  outgoing: "outgoing with people",
  warm: "warm and likable",
  supportive: "supportive with others",
  patient: "patient and steady",
  steady: "steady follow-through",
  calm: "calm under pressure",
  restless: "restless for change",
  impulsive: "acts on impulse",
  precise: "attention to detail",
  thorough: "thorough and careful",
  orderly: "organized approach",
  imaginative: "imaginative thinking",
  analytical: "analytical thinking",
  curious: "curious and observant",
};

const UNSCORED_MAP: Record<string, string[]> = {
  decisive: ["autonomy"],
  dogmatic: ["autonomy"],
  impulsive: ["pace"],
  observant: ["detail", "ingenuity"],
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

  const top = [...themeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);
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