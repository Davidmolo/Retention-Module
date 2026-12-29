import type { TraitScores } from "../types";
import { fallbackReasonFromLlm, type NarrativeBuildResult } from "./buildResult";
import { fallbackSummary } from "./fallback";
import { generateNarrativeViaLlm } from "./llmNarrative";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { validateNarrativeForSurvey } from "./validator";
import type { NarrativeSummary } from "./types";

export type WordDrivenNarrativeInput = {
  profilePattern: string;
  traitScores: TraitScores;
  jobScores: TraitScores;
  section1WordIds: string[];
  section2WordIds: string[];
};

/** Build narrative from submitted words + scores: LLM → validate → retry → deterministic fallback. */
export async function buildWordDrivenNarrativeWithMeta(
  input: WordDrivenNarrativeInput,
): Promise<NarrativeBuildResult> {
  const result = surveyResultFrom(input);
  const payload = buildSummaryPayload(result);

  const llm = await generateNarrativeViaLlm(input.profilePattern, payload, result);
  if (llm.narrative) {
    return { summary: llm.narrative, source: "grok", fallbackReason: null };
  }

  const reason = fallbackReasonFromLlm(llm);
  console.warn(
    `[wordSummary] using deterministic fallback pattern=${input.profilePattern} reason=${reason}`,
  );

  const summary = fallbackSummary(payload);
  const check = validateNarrativeForSurvey(summary, payload, result);
  if (!check.ok) {
    console.warn("[wordSummary] fallback validation:", check.errors.join("; "));
  }
  return { summary, source: "fallback", fallbackReason: reason };
}

export async function buildWordDrivenNarrative(input: WordDrivenNarrativeInput): Promise<NarrativeSummary> {
  return (await buildWordDrivenNarrativeWithMeta(input)).summary;
}

/** Synchronous fallback only (no API); for tests or when LLM must not run. */
export function buildWordDrivenNarrativeFallback(input: WordDrivenNarrativeInput): NarrativeSummary {
  const payload = buildSummaryPayload(surveyResultFrom(input));
  return fallbackSummary(payload);
}