import type { TraitScores } from "../types";
import { fallbackReasonFromLlm, type NarrativeBuildResult } from "./buildResult";
import { fallbackSummaryForPlan } from "./fallback";
import { generateNarrativeViaPlan } from "./llmPlanNarrative";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { checksPassedFromErrors, validateNarrativeForPlan, validateNarrativeForSurvey } from "./validator";
import { fixSoComma, fixThoughComma } from "./styleChecks";
import type { NarrativeSummary } from "./types";

function cleanPunctuation(text: string): string {
  return fixSoComma(fixThoughComma(text));
}

function cleanThoughCommas(summary: NarrativeSummary): NarrativeSummary {
  return {
    traitsSummary: summary.traitsSummary.map(cleanPunctuation),
    jobBehaviorSummary: summary.jobBehaviorSummary.map(cleanPunctuation),
  };
}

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
  opts?: { surveyId?: string; forceFallback?: boolean },
): Promise<
  NarrativeBuildResult & {
    attempts?: number;
    durationMs?: number;
    model?: string;
    checksPassed?: string[];
    retries?: { id: string; check: string; passed: boolean }[];
    validationOk?: boolean;
    accepted?: boolean;
  }
> {
  const result = surveyResultFrom(input);
  const payload = buildSummaryPayload(result);
  const plan = buildNarrativePlan(result);

  if (opts?.forceFallback) {
    const summary = cleanThoughCommas(fallbackSummaryForPlan(plan, payload));
    const check = validateNarrativeForPlan(summary, plan, payload, result, {
      lenientShort: true,
      lenientPage: true,
      skipStyleChecks: true,
    });
    return {
      summary,
      source: "fallback",
      fallbackReason: "Forced fallback (test)",
      attempts: 0,
      durationMs: 0,
      model: "fallback",
      checksPassed: checksPassedFromErrors(check.errors),
    };
  }

  const llm = await generateNarrativeViaPlan(plan, result, payload, { surveyId: opts?.surveyId });
  if (llm.narrative) {
    const source = llm.narrativeSource === "partial" ? "partial" : "grok";
    const partialNote =
      llm.partialReplaced?.length ? `partial_replaced=${llm.partialReplaced.join(",")}` : null;
    return {
      summary: cleanThoughCommas(llm.narrative),
      source,
      fallbackReason: partialNote,
      attempts: llm.attempts,
      durationMs: llm.durationMs,
      model: llm.model,
      checksPassed: llm.checksPassed,
      retries: llm.retries,
      validationOk: llm.validationOk,
      accepted: llm.accepted,
    };
  }

  const reason = llm.reason || fallbackReasonFromLlm(llm);
  console.warn(
    `[wordSummary] using deterministic fallback pattern=${input.profilePattern} reason=${reason}`,
  );

  const summary = cleanThoughCommas(fallbackSummaryForPlan(plan, payload));
  const check = validateNarrativeForSurvey(summary, payload, result);
  if (!check.ok) {
    console.warn("[wordSummary] fallback validation:", check.errors.join("; "));
  }
  const planCheck = validateNarrativeForPlan(summary, plan, payload, result, {
    lenientShort: true,
    lenientPage: true,
    skipStyleChecks: true,
  });
  return {
    summary,
    source: "fallback",
    fallbackReason: reason,
    attempts: llm.attempts,
    durationMs: llm.durationMs,
    model: llm.model,
    checksPassed: checksPassedFromErrors(planCheck.errors),
  };
}

export async function buildWordDrivenNarrative(input: WordDrivenNarrativeInput): Promise<NarrativeSummary> {
  return (await buildWordDrivenNarrativeWithMeta(input)).summary;
}

/** Synchronous fallback only (no API); for tests or when LLM must not run. */
export function buildWordDrivenNarrativeFallback(input: WordDrivenNarrativeInput): NarrativeSummary {
  const result = surveyResultFrom(input);
  return cleanThoughCommas(fallbackSummaryForPlan(buildNarrativePlan(result), buildSummaryPayload(result)));
}
