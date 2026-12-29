import { center, euTier, liTier } from "./payload";
import { buildNarrativePlan, type NarrativePlan } from "./narrativePlan";
import { page4DeltaAbcd } from "./shiftFacts";
import { JOB_SHIFT_MENTION_THRESHOLD } from "./shiftFacts";
import type { Band, SurveyResult, Trait } from "./types";
import { bandOf } from "./payload";

const TRAIT_TOPIC: Record<Trait, string> = {
  A: "autonomy",
  B: "social",
  C: "pace",
  D: "detail",
};

function strengthFromBand(band: Band): "strong" | "moderate" | null {
  if (band === "strongHigh" || band === "strongLow") return "strong";
  if (band === "moderateHigh" || band === "moderateLow") return "moderate";
  return null;
}

function positionFromBand(band: Band): "high" | "balanced" | "low" {
  if (band === "strongHigh" || band === "moderateHigh") return "high";
  if (band === "strongLow" || band === "moderateLow") return "low";
  return "balanced";
}

function title(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}

/** Mantas §7.1 table strings for Page 3 (excludes overall). */
export function page3TableLabels(survey: SurveyResult): string[] {
  const s1 = survey.s1;
  const out: string[] = [];
  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const topic = TRAIT_TOPIC[t];
    const band = bandOf(s1[t] - center(s1));
    const pos = positionFromBand(band);
    const strength = strengthFromBand(band);
    if (pos === "balanced") out.push(`${title(topic)} balanced`);
    else out.push(`${title(topic)} ${strength} ${pos}`);
  }
  out.push(`Energy ${euTier(s1.eu)}`);
  out.push(`Logic ${liTier(s1.L)}`);
  out.push(`Ingenuity ${liTier(s1.I)}`);
  return out;
}

/** Mantas §7.1 Page 4 shift list (excludes overall). */
export function page4TableLabels(survey: SurveyResult): string[] {
  const plan = buildNarrativePlan(survey);
  return plan.jobBehaviorSummary
    .filter((p) => p.id !== "overall")
    .map((p) => {
      if (p.meaning.includes("temper their assertiveness") || p.meaning.includes("still remaining strongly self-directed")) {
        return `${title(p.id)} down (still high)`;
      }
      const delta =
        p.id === "logic"
          ? survey.s2.L - survey.s1.L
          : p.id === "ingenuity"
            ? survey.s2.I - survey.s1.I
            : p.id === "energy"
              ? survey.s2.eu - survey.s1.eu
              : page4DeltaAbcd(
                  survey.s1,
                  survey.s2,
                  (Object.entries(TRAIT_TOPIC).find(([, v]) => v === p.id)?.[0] as Trait) ?? "A",
                );
      const dir = delta > 0 ? "up" : "down";
      return `${title(p.id)} ${dir}`;
    });
}

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

export function planMatchesTable(
  survey: SurveyResult,
  expectedPage3: string[],
  expectedPage4: string[],
): { ok: boolean; page3: string[]; page4: string[] } {
  const page3 = page3TableLabels(survey);
  const page4 = page4TableLabels(survey);
  const ok = page3.every((v, i) => v === expectedPage3[i]) && sameSet(page4, expectedPage4);
  return { ok, page3, page4 };
}