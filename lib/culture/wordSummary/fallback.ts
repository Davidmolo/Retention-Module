import { fallbackJobBehaviorSummary } from "./fallbackJob";
import { fallbackTraitsSummary } from "./fallbackTraits";
import type { NarrativeSummary, SummaryPayload } from "./types";

export type { NarrativeSummary };

export function fallbackSummary(p: SummaryPayload): NarrativeSummary {
  return {
    traitsSummary: fallbackTraitsSummary(p),
    jobBehaviorSummary: fallbackJobBehaviorSummary(p),
  };
}