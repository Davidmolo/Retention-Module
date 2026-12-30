import { patternAnchorFor } from "./patternAnchors";
import type { PlannedParagraph } from "./narrativePlan";
import type { SurveyResult } from "./types";
import { page3Band, positionFromBand } from "./narrativePlanBands";
import { center } from "./payload";
import type { Trait } from "./types";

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

/** V14 §4.1–4.4 — pattern anchor env + strength; V13 trade-off table. */
export function traitsOverallMeaning(survey: SurveyResult): string {
  const anchor = patternAnchorFor(survey.profilePattern);
  let env = anchor.opening.trim().replace(/\.$/, "");
  env = env.replace(/Steady pipelines where/i, "Steady, predictable work where");
  const strengthLine = anchor.closing.trim().replace(/\.$/, "");
  const s = strongestTrait(survey);
  const trade =
    s && TRADEOFF[s.topic]?.[s.pos]
      ? TRADEOFF[s.topic][s.pos]
      : "Weigh their natural style against what the role demands day to day.";
  return `${env}. Their strength is taking ownership in work that suits this pattern; ${strengthLine.charAt(0).toLowerCase() + strengthLine.slice(1)}. ${trade}`;
}

export type JobShiftMeta = { paragraph: PlannedParagraph; absDelta: number };

const BIGGEST_LABEL: Record<string, { up: string; down: string }> = {
  autonomy: { up: "taking the lead", down: "sharing decisions more" },
  social: { up: "being more outgoing and persuasive", down: "being more factual and less persuasive" },
  pace: { up: "slowing to a steadier pace", down: "moving faster when priorities change" },
  detail: { up: "following detail and procedure more closely", down: "tolerating more ambiguity" },
  logic: { up: "staying more objective", down: "handling people's feelings with more care" },
  ingenuity: { up: "trying new approaches", down: "sticking with established methods" },
  energy: { up: "stretching their energy further", down: "using less drive than usual" },
};

function strongCount(paras: PlannedParagraph[]): number {
  return paras.filter((p) => p.id !== "overall" && p.id !== "energy" && p.strength === "strong").length;
}

function biggestShiftLabel(meta: JobShiftMeta[]): string | null {
  const ranked = meta
    .filter((m) => m.paragraph.id !== "overall" && m.paragraph.id !== "energy")
    .sort((a, b) => b.absDelta - a.absDelta);
  const top = ranked[0];
  if (!top) return null;
  const id = top.paragraph.id;
  const up = top.paragraph.meaning.includes("more ") || top.paragraph.meaning.includes("considerably more");
  const down = top.paragraph.meaning.includes("less ") || top.paragraph.meaning.includes("cooperative");
  const dir = down && !up ? "down" : "up";
  const label = BIGGEST_LABEL[id]?.[dir];
  return label ? `The biggest change is ${label}.` : null;
}

/** V14 §4.5–4.6 — count strong shifts (incl. same-side) and name the largest. */
export function jobOverallMeaning(meta: JobShiftMeta[]): string {
  const paras = meta.map((m) => m.paragraph);
  const trait = paras.filter((p) => p.id !== "overall" && p.id !== "energy");
  if (trait.length === 0) {
    return "They feel their natural style already fits what the role asks, without major adjustments.";
  }
  const strong = strongCount(paras);
  const biggest = biggestShiftLabel(meta);
  if (strong >= 2) {
    return `${biggest ?? ""} The role asks for several noticeable changes from how they naturally work. Keeping them up may take ongoing effort and could affect their comfort over time.`.trim();
  }
  if (strong === 1) {
    return `${biggest ?? ""} Most of these adjustments are modest, though one stands out. Keeping up with that change may take some steady effort.`.trim();
  }
  const mildOnly = trait.every((p) => p.strength !== "strong");
  if (mildOnly) {
    return "These adjustments are fairly small, so they are likely to be manageable. The role asks for some changes, but nothing far from how they naturally work.";
  }
  return `${biggest ?? ""} Most of these adjustments are modest, though one stands out. Keeping up with that change may take some steady effort.`.trim();
}