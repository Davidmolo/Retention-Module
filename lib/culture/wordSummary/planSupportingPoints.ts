import type { Tier } from "./types";
import { euTier, liTier } from "./payload";
import type { SectionScores } from "./types";
import { page3Band, page3Level, positionFromBand } from "./narrativePlanBands";
import type { Trait } from "./types";

/** V14 §1.5 — when a Page 3 paragraph has no word themes. */
const PAGE3: Record<string, Record<string, string>> = {
  autonomy: {
    high: "Comfortable being responsible for outcomes.",
    balanced: "Adapts to what the team needs.",
    low: "Works well within a team and values input from others.",
  },
  pace: {
    high: "Comfortable with routine and sustained focus.",
    balanced: "Adjusts their speed to the task.",
    low: "Energized by tight timelines and may get restless with repetitive work.",
  },
  social: {
    high: "Comfortable meeting new people and presenting ideas.",
    balanced: "Can shift between social and focused work.",
    low: "Comfortable working independently for long stretches.",
  },
  detail: {
    high: "Most comfortable when expectations are well defined.",
    balanced: "Matches their level of care to the task.",
    low: "Comfortable when plans are still taking shape.",
  },
};

export function page3Supporting(topic: string, s1: SectionScores, t: Trait): string | null {
  const row = PAGE3[topic];
  if (!row) return null;
  if (topic === "energy") {
    const tier = euTier(s1.eu);
    const map: Record<Tier, string> = {
      high: "Can keep going through demanding periods.",
      moderate: "Does best when most of the work fits their strengths.",
      low: "Does best in a role that fits how they naturally work.",
    };
    return map[tier];
  }
  if (topic === "logic") {
    const tier = liTier(s1.L);
    const map: Record<Tier, string> = {
      high: "Stays composed when discussions become heated.",
      moderate: "Can be firm about facts while remaining considerate.",
      low: "Considers how decisions will affect the people involved.",
    };
    return map[tier];
  }
  if (topic === "ingenuity") {
    const tier = liTier(s1.I);
    if (tier === "low") return "Prefers improving what already works.";
    return "Their creative thinking grows with experience.";
  }
  const band = page3Band(s1, t);
  const level = page3Level(band);
  const pos = positionFromBand(band);
  const key = pos === "balanced" ? "balanced" : pos;
  return row[key] ?? row[level] ?? null;
}

/** V14 §1.6 — when a Page 4 paragraph has no word themes. */
const PAGE4: Record<string, { up: string; down: string }> = {
  autonomy: {
    up: "They feel expected to take the lead more often.",
    down: "They feel expected to check with others before acting.",
  },
  social: {
    up: "They feel expected to build relationships through conversation.",
    down: "They feel expected to focus on the concrete parts of the work.",
  },
  pace: {
    up: "They feel expected to be patient with routine tasks.",
    down: "They feel expected to respond quickly to changing priorities.",
  },
  detail: {
    up: "They feel expected to double-check their work and follow set steps.",
    down: "They feel expected to tolerate more ambiguity.",
  },
  logic: {
    up: "They feel expected to keep personal feelings out of decisions.",
    down: "They feel expected to handle people's personal situations with care.",
  },
  ingenuity: {
    up: "They feel expected to suggest new approaches.",
    down: "They feel expected to stick with established methods.",
  },
  energy: {
    up: "They feel expected to put in extra effort.",
    down: "They feel the role leaves some of their drive unused.",
  },
};

export function page4Supporting(topic: string, dir: "up" | "down"): string | null {
  return PAGE4[topic]?.[dir] ?? null;
}