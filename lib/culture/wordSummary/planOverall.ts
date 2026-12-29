import { center } from "./payload";
import { page3Band, positionFromBand } from "./narrativePlanBands";
import type { PlannedParagraph } from "./narrativePlan";
import type { SurveyResult, Trait } from "./types";

const TOPIC: Record<Trait, string> = { A: "autonomy", B: "social", C: "pace", D: "detail" };
const TRAIT_ORDER: Trait[] = ["A", "C", "B", "D"];

function strongestTrait(survey: SurveyResult): { topic: string; pos: "high" | "low" } | null {
  let best: { topic: string; pos: "high" | "low"; d: number } | null = null;
  for (const t of TRAIT_ORDER) {
    const band = page3Band(survey.s1, t);
    const pos = positionFromBand(band);
    if (pos === "balanced") continue;
    const d = Math.abs(survey.s1[t] - center(survey.s1));
    if (!best || d > best.d) best = { topic: TOPIC[t], pos, d };
  }
  return best ? { topic: best.topic, pos: best.pos } : null;
}

const TRADEOFF: Record<string, Record<"high" | "low", string>> = {
  autonomy: {
    high: "May move ahead before getting agreement from others.",
    low: "May hesitate to take charge without clear direction.",
  },
  social: {
    high: "May rely on persuasion when specifics are needed.",
    low: "May seem distant to people who expect more interaction.",
  },
  pace: {
    high: "May resist frequent changes in priority.",
    low: "May lose interest in slow, repetitive work.",
  },
  detail: {
    high: "May be uncomfortable when expectations are loosely defined.",
    low: "May need support with details and follow-through.",
  },
};

function bestFitEnvironment(survey: SurveyResult): string {
  const s = strongestTrait(survey);
  if (!s) return "Roles with clear priorities and a mix of collaboration and independent work.";
  switch (s.topic) {
    case "autonomy":
      return s.pos === "high"
        ? "Work that rewards initiative, decisions, and visible results."
        : "Structured teams with shared goals and explicit direction.";
    case "social":
      return s.pos === "high"
        ? "People-facing work with room to persuade and build relationships."
        : "Focused work with clear facts and limited politics.";
    case "pace":
      return s.pos === "high"
        ? "Steady pipelines where quality and follow-through matter."
        : "Fast-moving settings with variety and tight deadlines.";
    case "detail":
      return s.pos === "high"
        ? "Roles that value accuracy, procedure, and careful execution."
        : "Big-picture work with flexibility and less rigid process.";
    default:
      return "Work that matches their natural strengths and pace.";
  }
}

function mainStrength(survey: SurveyResult): string {
  const s = strongestTrait(survey);
  if (!s) return "They adapt their style to what the situation requires.";
  const band = page3Band(survey.s1, TRAIT_ORDER.find((t) => TOPIC[t] === s.topic)!);
  const strong = band === "strongHigh" || band === "strongLow";
  const label =
    s.topic === "autonomy"
      ? "taking ownership"
      : s.topic === "social"
        ? "working with people"
        : s.topic === "pace"
          ? s.pos === "high"
            ? "steady execution"
            : "moving quickly"
          : s.pos === "high"
            ? "precision and procedure"
            : "flexibility and big-picture focus";
  return strong ? `Their main strength is ${label}.` : `They show a noticeable preference for ${label}.`;
}

/** V13 §5.1–5.3 */
export function traitsOverallMeaning(survey: SurveyResult): string {
  const s = strongestTrait(survey);
  const trade =
    s && TRADEOFF[s.topic]?.[s.pos]
      ? TRADEOFF[s.topic][s.pos]
      : "Weigh their natural style against what the role demands day to day.";
  return (
    `Best environment: ${bestFitEnvironment(survey)} ` +
    `Main strength: ${mainStrength(survey)} ` +
    `Trade-off for managers: ${trade}`
  );
}

function strongShiftCount(shifts: PlannedParagraph[]): number {
  return shifts.filter((p) => p.id !== "overall" && p.id !== "energy" && p.meaning.includes("considerably")).length;
}

function mildOnly(shifts: PlannedParagraph[]): boolean {
  const trait = shifts.filter((p) => p.id !== "overall" && p.id !== "energy");
  return trait.length > 0 && trait.every((p) => p.meaning.includes("somewhat"));
}

/** V13 §5.4 — same text used for Grok plan and fallback. */
export function jobOverallMeaning(shifts: PlannedParagraph[]): string {
  const trait = shifts.filter((p) => p.id !== "overall" && p.id !== "energy");
  if (trait.length === 0) {
    return "They feel their natural style already fits what the role asks, without major adjustments.";
  }
  const strong = strongShiftCount(shifts);
  if (mildOnly(shifts)) {
    return "These adjustments are fairly small, so they are likely to be manageable. The role asks for some changes, but nothing far from how they naturally work.";
  }
  if (strong >= 2) {
    return "The role asks for several noticeable changes from how they naturally work. Keeping them up may take ongoing effort and could affect their comfort over time.";
  }
  if (strong === 1) {
    return "Most of these adjustments are modest, though one stands out. Keeping up with that change may take some steady effort.";
  }
  return "These adjustments are fairly small, so they are likely to be manageable. The role asks for some changes, but nothing far from how they naturally work.";
}