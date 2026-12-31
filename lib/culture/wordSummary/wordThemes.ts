import type { PlanStrength } from "./narrativePlan";
import { filterThemesForParagraph, themeCountsFromWords, themeForWord, topThemesFromWords } from "./themeMap";
import type { SurveyResult, Tier } from "./types";

export { themeForWord, topThemesFromWords };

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

const UNSCORED: Record<string, { topic: string; minPos?: "high" | "moderate" }[]> = {
  decisive: [{ topic: "autonomy", minPos: "high" }],
  dogmatic: [{ topic: "autonomy", minPos: "high" }],
  individualistic: [{ topic: "autonomy", minPos: "high" }],
  loquacious: [{ topic: "social", minPos: "high" }],
  polished: [{ topic: "social", minPos: "high" }],
  lingering: [{ topic: "pace", minPos: "high" }],
  nonchalant: [{ topic: "pace", minPos: "high" }],
  unconcerned: [{ topic: "pace", minPos: "high" }],
  impulsive: [{ topic: "pace", minPos: "low" }],
  observant: [{ topic: "ingenuity", minPos: "moderate" }],
  resourceful: [{ topic: "ingenuity", minPos: "moderate" }],
  idealistic: [{ topic: "ingenuity", minPos: "moderate" }],
};

function wordsForPage3(input: ThemeInput): string[] {
  const { topic, survey, position, logicTier, ingenuityTier } = input;
  if (topic === "energy") return [];
  if (topic === "logic") {
    return logicTier === "low" || position === "low" ? survey.s1Words.L : [];
  }
  if (topic === "ingenuity") {
    const tier = ingenuityTier ?? (position === "low" ? "low" : "high");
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
    const rules = UNSCORED[norm(w)];
    if (!rules) return false;
    return rules.some((r) => {
      if (r.topic !== topic) return false;
      if (r.minPos === "moderate" && ingenuityTier) {
        return ingenuityTier === "moderate" || ingenuityTier === "high";
      }
      return true;
    });
  });
}

export function themesForParagraph(input: ThemeInput): { themes: string[]; exampleWords: string[] } {
  const raw =
    input.page === 3
      ? [...wordsForPage3(input), ...extraUnscored(input.survey, input.topic, input.ingenuityTier)]
      : wordsForPage4(input);
  if (!raw.length) return { themes: [], exampleWords: [] };
  const ingenuityUp = input.page === 4 && input.topic === "ingenuity" && input.shift === "up";
  const ranked = themeCountsFromWords(raw, { ingenuityUp, max: 4 });
  const filtered = filterThemesForParagraph(
    ranked.map((r) => r.theme),
    {
      page: input.page,
      topic: input.topic,
      shift: input.shift,
      logicLowPage3: input.page === 3 && input.topic === "logic" && input.logicTier === "low",
    },
  );
  const countOf = (theme: string) => ranked.find((r) => r.theme === theme)?.count ?? 0;
  const themes = filtered.slice(0, 2);
  const rest = filtered.slice(2).filter((theme) => countOf(theme) >= 2);
  if (rest.length === 1) themes.push(rest[0]);
  else if (rest.length > 1) {
    const pick = rest.reduce((best, theme) => (countOf(theme) >= countOf(best) ? theme : best));
    themes.push(pick);
  }
  return { themes, exampleWords: raw.slice(0, 4) };
}
