import { fallbackJobBehaviorSummary } from "./fallbackJob";
import { fallbackTraitsSummary } from "./fallbackTraits";
import { fallbackTextForPlanParagraph, type NarrativePlan } from "./narrativePlan";
import type { NarrativeSummary, SummaryPayload } from "./types";

export type { NarrativeSummary };

export function fallbackSummary(p: SummaryPayload): NarrativeSummary {
  return {
    traitsSummary: fallbackTraitsSummary(p),
    jobBehaviorSummary: fallbackJobBehaviorSummary(p),
  };
}

/** V19 §3 — plan-aligned fallback so Page 3/4 counts and the overall paragraph stay intact. */
export function fallbackSummaryForPlan(plan: NarrativePlan, payload: SummaryPayload): NarrativeSummary {
  return {
    traitsSummary: plan.traitsSummary.map((p) =>
      fallbackTextForPlanParagraph(p, payload, "traitsSummary"),
    ),
    jobBehaviorSummary: plan.jobBehaviorSummary.map((p) =>
      fallbackTextForPlanParagraph(p, payload, "jobBehaviorSummary"),
    ),
  };
}