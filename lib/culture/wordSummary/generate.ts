import type { TraitScores } from "../types";
import { fallbackSummary } from "./fallback";
import { generateNarrativeViaLlm } from "./llmNarrative";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { validateNarrativeForSurvey, validateNarrativeSummary } from "./validator";
import type { NarrativeSummary } from "./types";

export type WordDrivenNarrativeInput = {
  profilePattern: string;
  traitScores: TraitScores;
  jobScores: TraitScores;
  section1WordIds: string[];
  section2WordIds: string[];
};

/** Build narrative from submitted words + scores: LLM → validate → retry → deterministic fallback. */
export async function buildWordDrivenNarrative(input: WordDrivenNarrativeInput): Promise<NarrativeSummary> {
  const result = surveyResultFrom(input);
  const payload = buildSummaryPayload(result);

  const llm = await generateNarrativeViaLlm(input.profilePattern, payload, result);
  if (llm.narrative) return llm.narrative;

  const errDetail = llm.validationErrors?.length
    ? llm.validationErrors.join("; ")
    : llm.reason;
  console.warn(
    `[wordSummary] using deterministic fallback pattern=${input.profilePattern} reason=${llm.reason}${llm.validationErrors?.length ? ` errors=${errDetail}` : ""}`,
  );

  const summary = fallbackSummary(payload);
  const check = validateNarrativeForSurvey(summary, payload, result);
  if (!check.ok) {
    console.warn("[wordSummary] fallback validation:", check.errors.join("; "));
  }
  return summary;
}

/** Synchronous fallback only (no API); for tests or when LLM must not run. */
export function buildWordDrivenNarrativeFallback(input: WordDrivenNarrativeInput): NarrativeSummary {
  const payload = buildSummaryPayload(surveyResultFrom(input));
  return fallbackSummary(payload);
}