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

const STRENGTH: Record<string, Record<"high" | "low", string>> = {
  autonomy: {
    high: "taking ownership and driving results",
    low: "cooperating and sharing decisions",
  },
  social: {
    high: "building rapport and persuading others",
    low: "working independently and staying factual",
  },
  pace: {
    high: "steady, patient focus",
    low: "moving quickly and handling variety",
  },
  detail: {
    high: "precision and clear procedures",
    low: "flexibility and big-picture focus",
  },
};

function envSentence(survey: SurveyResult, anchorOpening: string): string {
  const s = strongestTrait(survey);
  if (s?.topic === "detail" && s.pos === "low") {
    return "They do best in big-picture work with flexibility and less rigid process.";
  }
  if (s?.topic === "autonomy" && s.pos === "low") {
    return "They do best in collaborative settings with shared direction and room to adapt.";
  }
  let env = anchorOpening.trim().replace(/\.$/, "");
  env = env.replace(/Steady pipelines where/i, "Steady, predictable work where");
  if (env.includes(";")) {
    const [a, b] = env.split(";").map((s) => s.trim());
    if (b?.toLowerCase().startsWith("leads ")) {
      env = `${a}, leading${b.slice(5)}`;
    } else if (b) {
      env = `${a}, ${b.charAt(0).toLowerCase()}${b.slice(1)}`;
    } else {
      env = a;
    }
  }
  return env.charAt(0).toUpperCase() + env.slice(1).replace(/\.\.+/g, ".");
}

const PATTERN_STRENGTH: Record<string, string> = {
  Craftsman: "steady, quality work",
  Debater: "seeing the large picture and adapting to change",
  Specialist: "accuracy and careful follow-through",
  Enterpriser: "driving results with urgency",
  Persuader: "persuading others and delegating well",
  "Technical Expert": "mastering technical detail with independence",
};

function strengthPhrase(survey: SurveyResult): string {
  const byPattern = PATTERN_STRENGTH[survey.profilePattern];
  if (byPattern) return byPattern;
  const s = strongestTrait(survey);
  if (s && STRENGTH[s.topic]?.[s.pos]) return STRENGTH[s.topic][s.pos];
  return "adapting their approach to the work";
}

/** V15 §3 — three plain sentences: environment, strength, trade-off. */
export function traitsOverallMeaning(survey: SurveyResult): string {
  const anchor = patternAnchorFor(survey.profilePattern);
  const env = envSentence(survey, anchor.opening);
  const s = strongestTrait(survey);
  const strength = strengthPhrase(survey);
  const trade =
    s && TRADEOFF[s.topic]?.[s.pos]
      ? TRADEOFF[s.topic][s.pos]
      : "Weigh their natural style against what the role demands day to day.";
  const body = `${env}. Their strength is ${strength}. ${trade}`.replace(/\.\.+/g, ".");
  return body;
}

export type JobShiftMeta = { paragraph: PlannedParagraph; absDelta: number; dir: "up" | "down" };

/** V15 §1.2 — largest shift topic + direction. */
const BIGGEST_LABEL: Record<string, { up: string; down: string }> = {
  autonomy: { up: "taking more of a lead", down: "being less assertive and more cooperative" },
  social: { up: "being more outgoing and persuasive", down: "being more factual and less persuasive" },
  pace: { up: "slowing to a steadier pace", down: "moving to a faster pace" },
  detail: {
    up: "paying more attention to detail and procedure",
    down: "focusing less on detail and rules",
  },
  logic: {
    up: "becoming more detached and objective",
    down: "showing more emotion and sensitivity to people",
  },
  ingenuity: { up: "using more inventive thinking", down: "having less room for inventive thinking" },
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
  const label = BIGGEST_LABEL[top.paragraph.id]?.[top.dir];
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