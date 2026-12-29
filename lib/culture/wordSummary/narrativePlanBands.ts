import { bandOf, center } from "./payload";
import type { Page3Level } from "./narrativePlanMeanings";
import type { Band, SectionScores, Trait } from "./types";

export function page3Level(band: Band): Page3Level {
  if (band === "strongHigh") return "strongHigh";
  if (band === "moderateHigh") return "moderateHigh";
  if (band === "strongLow") return "strongLow";
  if (band === "moderateLow") return "moderateLow";
  return "balanced";
}

export function page3Band(s1: SectionScores, t: Trait): Band {
  return bandOf(s1[t] - center(s1));
}

export function positionFromBand(band: Band): "high" | "balanced" | "low" {
  if (band === "strongHigh" || band === "moderateHigh") return "high";
  if (band === "strongLow" || band === "moderateLow") return "low";
  return "balanced";
}