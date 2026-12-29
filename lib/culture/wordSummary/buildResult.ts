import type { LlmNarrativeResult } from "./llmResult";
import type { NarrativeSummary } from "./types";

export type NarrativeSource = "grok" | "fallback" | "partial";

export type NarrativeBuildResult = {
  summary: NarrativeSummary;
  source: NarrativeSource;
  fallbackReason: string | null;
};

export function fallbackReasonFromLlm(llm: LlmNarrativeResult): string {
  const parts = [llm.reason];
  if (llm.validationErrors?.length) {
    parts.push(llm.validationErrors.slice(0, 10).join(" | "));
  }
  return parts.join(": ").slice(0, 4000);
}