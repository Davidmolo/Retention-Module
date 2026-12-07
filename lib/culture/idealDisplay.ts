import { TRAIT_AXES, type IdealProfile } from "./types";

export function idealPatternLabel(ideal: IdealProfile): string {
  const label = ideal.patternLabel?.trim();
  if (label) return label;
  const key = ideal.patternKey?.trim() || "balanced";
  if (key === "balanced") return "Balanced";
  return key
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function hasDistinctIdealShape(ideal: IdealProfile): boolean {
  if (ideal.patternLabel?.trim()) return true;
  const s = ideal.axisScores;
  return TRAIT_AXES.some((a) => s[a] !== 5);
}