import { center, euTier, liTier } from "./payload";
import { patternAnchorFor } from "./patternAnchors";
import type { PlannedParagraph } from "./narrativePlan";
import { page3Band, positionFromBand } from "./narrativePlanBands";
import type { SurveyResult, Trait } from "./types";

const TRAIT_ORDER: Trait[] = ["A", "C", "B", "D"];
const TOPIC: Record<Trait, string> = { A: "autonomy", B: "social", C: "pace", D: "detail" };

function anchorOpeningFor(survey: SurveyResult): string {
  const anchor = patternAnchorFor(survey.profilePattern);
  let open = anchor.opening;
  const autonomyBand = page3Band(survey.s1, "A");
  const autonomyPos = positionFromBand(autonomyBand);
  if (autonomyPos === "balanced" && /\bcooperative\b/i.test(open)) {
    open = open.replace(/,?\s*cooperative\s*(and\s*)?/i, " ");
  }
  return open.trim();
}

/** V12 §5.2 — trade-off must not contradict pace vs detail. */
function managerTradeoff(survey: SurveyResult): string {
  let strongest: { topic: string; abs: number } | null = null;
  for (const t of TRAIT_ORDER) {
    const d = Math.abs(survey.s1[t] - center(survey.s1));
    const band = page3Band(survey.s1, t);
    const pos = positionFromBand(band);
    if (pos === "balanced") continue;
    if (!strongest || d > strongest.abs) strongest = { topic: TOPIC[t], abs: d };
  }
  if (!strongest) {
    return "They adapt across situations; clarify priorities when the role mixes speed and precision.";
  }
  switch (strongest.topic) {
    case "pace":
      return positionFromBand(page3Band(survey.s1, "C")) === "low"
        ? "They may lose patience with slow, repetitive work or heavy procedure."
        : "They may resist constant urgency and prefer time to finish work carefully.";
    case "detail":
      return positionFromBand(page3Band(survey.s1, "D")) === "high"
        ? "Strong attention to procedure can slow decisions when speed matters."
        : "They may skim detail and rely on others for follow-through and accuracy.";
    case "autonomy":
      return positionFromBand(page3Band(survey.s1, "A")) === "high"
        ? "They may push ahead without enough alignment when consensus matters."
        : "They may hold back from leading when the role needs decisive ownership.";
    case "social":
      return positionFromBand(page3Band(survey.s1, "B")) === "high"
        ? "They may lean on persuasion when facts and brevity are enough."
        : "They may seem reserved when the role needs visible relationship-building.";
    default:
      return "Weigh their natural style against the pace and collaboration the role requires.";
  }
}

export function traitsOverallMeaning(survey: SurveyResult): string {
  const open = anchorOpeningFor(survey);
  const trade = managerTradeoff(survey);
  const anchor = patternAnchorFor(survey.profilePattern);
  return (
    `Describe this person for a hiring manager in plain language (not "the ${survey.profilePattern} profile"). ` +
    `Natural style: ${open} ` +
    `Trade-off a manager should know: ${trade} ` +
    `Fit note: ${anchor.closing}`
  );
}

export function jobOverallMeaning(shifts: PlannedParagraph[], survey: SurveyResult): string {
  const traitShifts = shifts.filter((p) => p.id !== "overall" && p.id !== "energy");
  const energyUp = shifts.some((p) => p.id === "energy" && p.meaning.includes("more energy"));
  const strongCount = traitShifts.filter((p) => p.meaning.includes("considerably")).length;

  if (traitShifts.length <= 2 && strongCount === 0) {
    return "These perceived adjustments are relatively small and likely manageable day to day.";
  }
  if (strongCount >= 2 || (energyUp && traitShifts.length >= 2)) {
    return (
      "Several of these adjustments are considerable; keeping them up may take ongoing effort " +
      "and could affect comfort over time."
    );
  }
  if (energyUp) {
    return "Using more energy than feels natural can wear on them if the role keeps that demand high.";
  }
  const logicLow = liTier(survey.s1.L) === "low";
  const euLow = euTier(survey.s1.eu) === "low";
  if (logicLow && euLow) {
    return "These role expectations ask for noticeable adjustments; sustaining them may take steady effort.";
  }
  return "These perceived role adjustments are meaningful; managers should notice when friction or fatigue shows up.";
}