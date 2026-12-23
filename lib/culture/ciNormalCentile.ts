import { readFileSync } from "fs";
import path from "path";
import type { TraitAxis } from "./types";

export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a);
  return sign * y;
}

export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** 0–10 dot from raw count using normal CDF and section norms (A, B, C, D, I). */
export function scoreDotCentile(raw: number, mu: number, sd: number): number {
  if (raw <= 0) return 0;
  const p = 10 * normalCdf((raw - mu) / sd);
  let dot = Math.round(p);
  if (dot === 0 && p > 0.49) dot = 1;
  return Math.max(0, Math.min(10, dot));
}

type NormsFile = {
  survey: Record<"A" | "B" | "C" | "D" | "I", { mean: number; sd: number }>;
  job: Record<"A" | "B" | "C" | "D" | "I", { mean: number; sd: number }>;
};

let normsCache: NormsFile | null = null;

function normsPath() {
  return (
    process.env.CULTURE_CI_NORMS_PATH?.trim() ||
    path.join(process.cwd(), "data", "culture", "ci-norms.json")
  );
}

function loadNorms(): NormsFile {
  if (normsCache) return normsCache;
  const raw = JSON.parse(readFileSync(normsPath(), "utf8")) as NormsFile;
  normsCache = raw;
  return normsCache;
}

export function axisDotCentile(
  axis: Exclude<TraitAxis, "L">,
  raw: number,
  section: "survey" | "job",
): number {
  const { mean, sd } = loadNorms()[section][axis];
  return scoreDotCentile(raw, mean, sd);
}