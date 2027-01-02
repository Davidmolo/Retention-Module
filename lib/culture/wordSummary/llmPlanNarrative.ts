import type { NarrativePlan, PlannedParagraph } from "./narrativePlan";
import { fallbackTextForPlanParagraph } from "./narrativePlan";
import {
  PLAN_SYSTEM_PROMPT,
  planForGrok,
  planLockedRetryPrompt,
  planRetryUserPrompt,
  planUserPrompt,
} from "./promptPlan";
import type { SummaryPayload, SurveyResult } from "./types";
import type { NarrativeSummary } from "./types";
import { NARRATIVE_FAILURE, failureFromHttpStatus } from "./narrativeFailure";
import type { LlmNarrativeResult } from "./llmResult";
import {
  appendNarrativeAttemptLog,
  logNarrativeAttempt,
  persistNarrativePlan,
  persistNarrativeRejected,
  type NarrativeAttemptEntry,
  type StoredNarrativeAttempt,
} from "./narrativeAttemptLog";
import {
  checksPassedFromErrors,
  failedParagraphs,
  validateNarrativeForPlan,
  validatePlanParagraphs,
  type ParagraphValidation,
} from "./validator";
import { onlySoftRetryErrors } from "./styleChecks";

function chosenWordLabels(survey: SurveyResult): string[] {
  const scales = ["A", "B", "C", "D", "L", "I", "X"] as const;
  return [...new Set(scales.flatMap((k) => [...(survey.s1Words[k] ?? []), ...(survey.s2Words[k] ?? [])]))];
}

const XAI_CHAT_URL = "https://api.x.ai/v1/chat/completions";
const TRANSPORT_RETRIES = 2;
const TRANSPORT_DELAYS_MS = [2000, 8000];
const VALIDATION_ATTEMPTS = 3;
const PARTIAL_FALLBACK_MAX = 2;

function onlyShortWordErrors(errors: string[]): boolean {
  return errors.length > 0 && errors.every((e) => /under \d+ words/i.test(e));
}

type RetryLog = { id: string; check: string; passed: boolean; before?: string; after?: string };

function paraWordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function hasWorkSituation(text: string): boolean {
  return /\b(during a |during an |in a |in an |customer conversation|handoff|deadline|meeting|report review|when preparing)\b/i.test(
    text,
  );
}

function paragraphText(summary: NarrativeSummary, plan: NarrativePlan, tag: string): string {
  const m = tag.match(/^(traitsSummary|jobBehaviorSummary)\[(\w+)\]/);
  if (!m) return "";
  const plans = m[1] === "traitsSummary" ? plan.traitsSummary : plan.jobBehaviorSummary;
  const paras = m[1] === "traitsSummary" ? summary.traitsSummary : summary.jobBehaviorSummary;
  return paras[plans.findIndex((p) => p.id === m[2])] ?? "";
}

function setParagraphText(summary: NarrativeSummary, plan: NarrativePlan, tag: string, text: string): void {
  const m = tag.match(/^(traitsSummary|jobBehaviorSummary)\[(\w+)\]/);
  if (!m) return;
  const plans = m[1] === "traitsSummary" ? plan.traitsSummary : plan.jobBehaviorSummary;
  const paras = m[1] === "traitsSummary" ? summary.traitsSummary : summary.jobBehaviorSummary;
  const i = plans.findIndex((p) => p.id === m[2]);
  if (i >= 0) paras[i] = text;
}

function recordParagraphRetries(retries: RetryLog[], failed: ParagraphValidation[], summary: NarrativeSummary, plan: NarrativePlan): void {
  for (const f of failed) {
    const raw = f.errors[0] ?? "validation";
    const check = raw.replace(/^(traitsSummary|jobBehaviorSummary)\[[^\]]+\]\s*/, "").replace(/\.$/, "");
    const id = `${f.section}[${f.id}]`;
    retries.push({ id, check, passed: false, before: paragraphText(summary, plan, id) });
  }
}

async function persistPlanAttempt(
  surveyId: string | undefined,
  entry: StoredNarrativeAttempt,
  extra?: { durationMs?: number; finishReason?: string; tokens?: NarrativeAttemptEntry["tokens"]; raw?: string },
): Promise<void> {
  logNarrativeAttempt({
    surveyId,
    attempt: entry.attempt,
    durationMs: extra?.durationMs,
    finishReason: extra?.finishReason,
    tokens: extra?.tokens,
    httpStatus: entry.httpStatus,
    reason: entry.reason,
    validationOk: entry.validationOk,
    errors: entry.errors?.slice(0, 8),
    rejectedOutput: extra?.raw,
  });
  if (!surveyId) return;
  if (extra?.raw && entry.validationOk === false) {
    await persistNarrativeRejected(surveyId, extra.raw).catch(() => undefined);
  }
  if (process.env.DATABASE_URL) await appendNarrativeAttemptLog(surveyId, entry);
}

function isThemeReversalFailure(errors: string[]): boolean {
  return errors.some((e) => e.includes("Theme reversed"));
}

function themeReversalFailed(failed: ParagraphValidation[]): ParagraphValidation[] {
  return failed.filter((f) => f.errors.some((e) => e.includes("Theme reversed")));
}

function grokTimeoutMs(): number {
  return Math.max(20_000, Number(process.env.XAI_REQUEST_TIMEOUT_MS) || 90_000);
}

function maxTokens(): number {
  return Math.max(2048, Number(process.env.CULTURE_SUMMARY_MAX_TOKENS) || 4096);
}

type IdText = { id: string; text: string };

function parsePlanJson(raw: string): { traitRows: IdText[]; jobRows: IdText[] } | null {
  const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```\s*$/i, "");
  try {
    const o = JSON.parse(trimmed) as {
      traitsSummary?: IdText[];
      jobBehaviorSummary?: IdText[];
    };
    const traitRows = (o.traitsSummary ?? []).map((p) => ({
      id: String(p.id ?? "").trim(),
      text: String(p.text ?? "").trim(),
    }));
    const jobRows = (o.jobBehaviorSummary ?? []).map((p) => ({
      id: String(p.id ?? "").trim(),
      text: String(p.text ?? "").trim(),
    }));
    if (traitRows.length && traitRows.some((r) => !r.id || !r.text)) return null;
    if (jobRows.length && jobRows.some((r) => !r.id || !r.text)) return null;
    if (!traitRows.length && !jobRows.length) return null;
    return { traitRows, jobRows };
  } catch {
    return null;
  }
}

function rowsToSummary(traitRows: IdText[], jobRows: IdText[]): NarrativeSummary {
  return {
    traitsSummary: traitRows.map((r) => r.text),
    jobBehaviorSummary: jobRows.map((r) => r.text),
  };
}

function mergeSummary(
  base: NarrativeSummary,
  plan: NarrativePlan,
  traitRows: IdText[],
  jobRows: IdText[],
): NarrativeSummary {
  const traits = [...base.traitsSummary];
  const jobs = [...base.jobBehaviorSummary];
  if (traitRows.length) {
    traitRows.forEach((row) => {
      const i = plan.traitsSummary.findIndex((p) => p.id === row.id);
      if (i >= 0) traits[i] = row.text;
    });
  }
  if (jobRows.length) {
    jobRows.forEach((row) => {
      const i = plan.jobBehaviorSummary.findIndex((p) => p.id === row.id);
      if (i >= 0) jobs[i] = row.text;
    });
  }
  return { traitsSummary: traits, jobBehaviorSummary: jobs };
}

async function fetchGrok(
  url: string,
  init: RequestInit,
  surveyId?: string,
): Promise<{ res: Response; attempt: number }> {
  let res = await fetch(url, init);
  let attempt = 1;
  while (
    attempt <= TRANSPORT_RETRIES &&
    (res.status === 429 || res.status >= 500 || res.status === 408)
  ) {
    const retryAfter = Number(res.headers.get("retry-after"));
    const pause =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1000
        : TRANSPORT_DELAYS_MS[attempt - 1] ?? 8000;
    console.warn(`[wordSummary] grok HTTP ${res.status}; retry ${attempt} after ${pause}ms`);
    logNarrativeAttempt({ surveyId, attempt, httpStatus: res.status, phase: "transport_retry" } as NarrativeAttemptEntry);
    await new Promise((r) => setTimeout(r, pause));
    res = await fetch(url, init);
    attempt += 1;
  }
  return { res, attempt };
}

function isLengthOnlyFailure(errors: string[]): boolean {
  return (
    errors.length > 0 &&
    errors.every((e) => /under \d+ words/.test(e) || /empty or under/.test(e))
  );
}

function applyPlanFallbacks(
  summary: NarrativeSummary,
  plan: NarrativePlan,
  payload: SummaryPayload,
  failed: ParagraphValidation[],
): { summary: NarrativeSummary; replacedIds: string[] } {
  const traits = [...summary.traitsSummary];
  const jobs = [...summary.jobBehaviorSummary];
  const replacedIds: string[] = [];
  for (const f of failed) {
    const list = f.section === "traitsSummary" ? plan.traitsSummary : plan.jobBehaviorSummary;
    const pl = list[f.index];
    if (!pl) continue;
    const current =
      f.section === "traitsSummary" ? traits[f.index] ?? "" : jobs[f.index] ?? "";
    const wc = current.trim().split(/\s+/).filter(Boolean).length;
    if (wc >= 8 && isLengthOnlyFailure(f.errors)) continue;
    if (onlySoftRetryErrors(f.errors)) continue;
    const text = fallbackTextForPlanParagraph(pl, payload, f.section);
    if (f.section === "traitsSummary") traits[f.index] = text;
    else jobs[f.index] = text;
    replacedIds.push(`${f.section}:${pl.id}`);
  }
  return { summary: { traitsSummary: traits, jobBehaviorSummary: jobs }, replacedIds };
}

function countFailedParas(results: ParagraphValidation[]): ParagraphValidation[] {
  return failedParagraphs(results);
}

export type PlanLlmMeta = {
  attempts: number;
  durationMs: number;
  model: string;
  narrativeSource?: "grok" | "partial";
  partialReplaced?: string[];
  checksPassed?: string[];
  retries?: RetryLog[];
  validationOk?: boolean;
  accepted?: boolean;
};

export async function generateNarrativeViaPlan(
  plan: NarrativePlan,
  survey: SurveyResult,
  payload: SummaryPayload,
  opts?: { surveyId?: string },
): Promise<LlmNarrativeResult & PlanLlmMeta> {
  const apiKey = process.env.XAI_API_KEY?.trim();
  const model =
    process.env.CULTURE_SUMMARY_MODEL?.trim() || process.env.XAI_MODEL?.trim() || "grok-4.3";
  const started = Date.now();
  let attempts = 0;

  if (!apiKey) {
    return {
      narrative: null,
      reason: NARRATIVE_FAILURE.MISSING_API_KEY,
      attempts: 0,
      durationMs: 0,
      model,
    };
  }

  const url = process.env.XAI_API_URL?.trim() || XAI_CHAT_URL;
  if (opts?.surveyId && process.env.DATABASE_URL) {
    await persistNarrativePlan(opts.surveyId, JSON.stringify(planForGrok(plan)));
  }

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: PLAN_SYSTEM_PROMPT },
    { role: "user", content: planUserPrompt(plan, chosenWordLabels(survey)) },
  ];

  let lastErrors: string[] = [];
  let lastRaw = "";
  let bestSummary: NarrativeSummary | null = null;
  let bestFailed: ParagraphValidation[] = [];
  let styleRetried = false;
  const retries: RetryLog[] = [];

  for (let valAttempt = 0; valAttempt < VALIDATION_ATTEMPTS; valAttempt++) {
    attempts += 1;
    try {
      const body = JSON.stringify({
        model,
        temperature: 0.35,
        max_tokens: maxTokens(),
        messages,
        response_format: { type: "json_object" },
      });
      const init: RequestInit = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(grokTimeoutMs()),
        body,
      };
      const { res } = await fetchGrok(url, init, opts?.surveyId);
      const durationMs = Date.now() - started;

      if (!res.ok) {
        const reason =
          res.status === 400 ? NARRATIVE_FAILURE.HTTP_ERROR : failureFromHttpStatus(res.status);
        await persistPlanAttempt(opts?.surveyId, { attempt: attempts, httpStatus: res.status, reason, validationOk: false }, { durationMs });
        return { narrative: null, reason, attempts, durationMs, model, validationErrors: lastErrors };
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string }; finish_reason?: string }[];
        usage?: { completion_tokens?: number; prompt_tokens?: number };
      };
      const raw = data.choices?.[0]?.message?.content;
      const finish = data.choices?.[0]?.finish_reason;
      if (!raw) {
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          reason: NARRATIVE_FAILURE.INVALID_JSON,
          validationOk: false,
        }, { durationMs, finishReason: finish });
        return { narrative: null, reason: NARRATIVE_FAILURE.INVALID_JSON, attempts, durationMs, model };
      }
      if (finish === "length") {
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          reason: NARRATIVE_FAILURE.TRUNCATED,
          validationOk: false,
          errors: ["Output truncated (finish_reason=length)."],
          rejectedJson: raw,
        }, { durationMs, finishReason: finish, raw });
        return {
          narrative: null,
          reason: NARRATIVE_FAILURE.TRUNCATED,
          attempts,
          durationMs,
          model,
          validationErrors: ["Output truncated (finish_reason=length)."],
        };
      }

      lastRaw = raw;
      const parsed = parsePlanJson(raw);
      if (!parsed) {
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          reason: NARRATIVE_FAILURE.INVALID_JSON,
          validationOk: false,
          rejectedJson: raw,
        }, { durationMs, finishReason: finish, raw });
        return { narrative: null, reason: NARRATIVE_FAILURE.INVALID_JSON, attempts, durationMs, model };
      }

      let traitRows = parsed.traitRows;
      let jobRows = parsed.jobRows;
      if (traitRows.length && traitRows.length !== plan.traitsSummary.length) {
        lastErrors = [`traitsSummary count ${traitRows.length} expected ${plan.traitsSummary.length}`];
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          validationOk: false,
          errors: lastErrors,
          rejectedJson: raw,
        }, { durationMs, finishReason: finish, raw });
        messages.push({ role: "assistant", content: raw });
        messages.push({ role: "user", content: planRetryUserPrompt(lastErrors, raw) });
        continue;
      }
      if (jobRows.length && jobRows.length !== plan.jobBehaviorSummary.length) {
        lastErrors = [`jobBehaviorSummary count ${jobRows.length} expected ${plan.jobBehaviorSummary.length}`];
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          validationOk: false,
          errors: lastErrors,
          rejectedJson: raw,
        }, { durationMs, finishReason: finish, raw });
        messages.push({ role: "assistant", content: raw });
        messages.push({ role: "user", content: planRetryUserPrompt(lastErrors, raw) });
        continue;
      }

      const traitIds = plan.traitsSummary.map((p) => p.id);
      const jobIds = plan.jobBehaviorSummary.map((p) => p.id);
      const idMismatch: string[] = [];
      traitRows.forEach((row, i) => {
        if (row.id !== traitIds[i]) idMismatch.push(`traitsSummary[${row.id}] expected id ${traitIds[i]}`);
      });
      jobRows.forEach((row, i) => {
        if (row.id !== jobIds[i]) idMismatch.push(`jobBehaviorSummary[${row.id}] expected id ${jobIds[i]}`);
      });
      if (idMismatch.length) {
        lastErrors = idMismatch;
        await persistPlanAttempt(opts?.surveyId, {
          attempt: attempts,
          validationOk: false,
          errors: lastErrors,
          rejectedJson: raw,
        }, { durationMs, finishReason: finish, raw });
        messages.push({ role: "assistant", content: raw });
        messages.push({ role: "user", content: planRetryUserPrompt(idMismatch, raw) });
        continue;
      }

      if (!traitRows.length && bestSummary) {
        const merged = mergeSummary(bestSummary, plan, [], jobRows);
        traitRows = plan.traitsSummary.map((p, i) => ({ id: p.id, text: merged.traitsSummary[i] }));
        jobRows = plan.jobBehaviorSummary.map((p, i) => ({ id: p.id, text: merged.jobBehaviorSummary[i] }));
      }
      if (!jobRows.length && bestSummary) {
        const merged = mergeSummary(bestSummary, plan, traitRows, []);
        traitRows = plan.traitsSummary.map((p, i) => ({ id: p.id, text: merged.traitsSummary[i] }));
        jobRows = plan.jobBehaviorSummary.map((p, i) => ({ id: p.id, text: merged.jobBehaviorSummary[i] }));
      }

      const summary =
        bestSummary
          ? mergeSummary(bestSummary, plan, traitRows, jobRows)
          : rowsToSummary(traitRows, jobRows);

      for (const r of retries) {
        if (r.after) continue;
        const after = paragraphText(summary, plan, r.id);
        r.after = after;
        if (/at least 18 words/.test(r.check) && r.before && paraWordCount(after) < paraWordCount(r.before)) {
          setParagraphText(summary, plan, r.id, r.before);
          r.after = r.before;
        }
        if (r.before && hasWorkSituation(r.before) && !hasWorkSituation(r.after ?? after)) {
          setParagraphText(summary, plan, r.id, r.before);
          r.after = r.before;
        }
      }

      if (!bestSummary) bestSummary = summary;

      const validateOpts = { lenientShort: valAttempt > 0, lenientPage: valAttempt > 0 };
      const paraResults = validatePlanParagraphs(summary, plan, payload, survey, validateOpts);
      const failed = countFailedParas(paraResults);
      const allErrors = paraResults.flatMap((p) => p.errors);
      lastErrors = allErrors;
      bestFailed = failed;

      const check = validateNarrativeForPlan(summary, plan, payload, survey, validateOpts);
      for (const r of retries) {
        if (r.passed) continue;
        const still = check.errors.some((e) => e.includes(r.id) && e.includes(r.check));
        r.passed = !still;
      }
      const failedRetry = retries.find((r) => !r.passed);
      const keepingSoft = !check.ok && onlySoftRetryErrors(check.errors) && styleRetried;
      await persistPlanAttempt(
        opts?.surveyId,
        {
          attempt: attempts,
          validationOk: check.errors.length === 0,
          accepted: check.ok || keepingSoft,
          errors: check.errors,
          rejectedJson: check.errors.length ? raw : undefined,
          retries: retries.length ? retries : undefined,
          paragraphId: failedRetry?.id ?? retries[0]?.id,
          check: failedRetry?.check ?? retries[0]?.check,
          passed: retries.length ? retries.every((r) => r.passed) : undefined,
          before: (failedRetry ?? retries[0])?.before,
          after: (failedRetry ?? retries[0])?.after,
        },
        { durationMs, finishReason: finish, tokens: data.usage, raw: check.errors.length ? raw : undefined },
      );

      if (check.ok) {
        return {
          narrative: summary,
          reason: "ok",
          attempts,
          durationMs,
          model,
          narrativeSource: "grok",
          checksPassed: checksPassedFromErrors([]),
          retries,
          validationOk: true,
          accepted: true,
        };
      }

      if (onlySoftRetryErrors(check.errors)) {
        if (styleRetried) {
          return {
            narrative: summary,
            reason: "ok",
            attempts,
            durationMs,
            model,
            narrativeSource: "grok",
            checksPassed: checksPassedFromErrors(check.errors),
            retries,
            validationOk: false,
            accepted: true,
          };
        }
        styleRetried = true;
        recordParagraphRetries(retries, failed, summary, plan);
        bestSummary = summary;
        messages.push({ role: "assistant", content: raw });
        messages.push({
          role: "user",
          content: planLockedRetryPrompt(plan, summary, check.errors),
        });
        continue;
      }

      if (onlyShortWordErrors(check.errors)) {
        const lenient = validateNarrativeForPlan(summary, plan, payload, survey, { lenientShort: true });
        if (lenient.ok) {
          return {
            narrative: summary,
            reason: "ok",
            attempts,
            durationMs,
            model,
            narrativeSource: "grok",
            checksPassed: checksPassedFromErrors([]),
            retries,
          };
        }
      }

      const structural = paraResults.some((p) => p.id.startsWith("_count"));
      recordParagraphRetries(retries, failed, summary, plan);
      if (structural || failed.length >= 3) {
        bestSummary = summary;
        messages.push({ role: "assistant", content: raw });
        messages.push({ role: "user", content: planRetryUserPrompt(check.errors, raw) });
        continue;
      }

      bestSummary = summary;
      messages.push({ role: "assistant", content: raw });
      messages.push({
        role: "user",
        content: planLockedRetryPrompt(plan, summary, check.errors),
      });
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      const reason = timedOut ? NARRATIVE_FAILURE.TIMEOUT : NARRATIVE_FAILURE.NETWORK_ERROR;
      console.error("[wordSummary] grok fetch", err);
      await persistPlanAttempt(opts?.surveyId, { attempt: attempts, reason, validationOk: false });
      if (bestSummary && bestFailed.length > 0 && bestFailed.length <= PARTIAL_FALLBACK_MAX) {
        const patched = applyPlanFallbacks(bestSummary, plan, payload, bestFailed);
        const recheck = validateNarrativeForPlan(patched.summary, plan, payload, survey, {
          lenientShort: true,
          lenientPage: true,
        });
        if (recheck.ok || bestFailed.length <= PARTIAL_FALLBACK_MAX) {
          return {
            narrative: patched.summary,
            reason: "ok",
            attempts,
            durationMs: Date.now() - started,
            model,
            narrativeSource: "partial",
            partialReplaced: patched.replacedIds,
            validationErrors: recheck.ok ? undefined : recheck.errors,
            checksPassed: checksPassedFromErrors(recheck.errors),
            retries,
          };
        }
      }
      return {
        narrative: null,
        reason,
        attempts,
        durationMs: Date.now() - started,
        model,
        validationErrors: lastErrors.length ? lastErrors : undefined,
      };
    }
  }

  if (bestSummary && onlyShortWordErrors(lastErrors)) {
    const lenient = validateNarrativeForPlan(bestSummary, plan, payload, survey, { lenientShort: true });
    if (lenient.ok) {
      return {
        narrative: bestSummary,
        reason: "ok",
        attempts,
        durationMs: Date.now() - started,
        model,
        narrativeSource: "grok",
        checksPassed: checksPassedFromErrors([]),
        retries,
      };
    }
  }

  if (bestSummary && onlySoftRetryErrors(lastErrors)) {
    return {
      narrative: bestSummary,
      reason: "ok",
      attempts,
      durationMs: Date.now() - started,
      model,
      validationOk: false,
      accepted: true,
      narrativeSource: "grok",
      checksPassed: checksPassedFromErrors(lastErrors),
      retries,
    };
  }

  const themeFailed = bestSummary ? themeReversalFailed(bestFailed) : [];
  if (bestSummary && themeFailed.length > 0 && themeFailed.length <= 3) {
    const patched = applyPlanFallbacks(bestSummary, plan, payload, themeFailed);
    const recheck = validateNarrativeForPlan(patched.summary, plan, payload, survey, {
      lenientShort: true,
      lenientPage: true,
    });
    if (recheck.ok) {
      return {
        narrative: patched.summary,
        reason: "ok",
        attempts,
        durationMs: Date.now() - started,
        model,
        narrativeSource: "partial",
        partialReplaced: patched.replacedIds,
        checksPassed: checksPassedFromErrors(recheck.errors),
        retries,
      };
    }
  }

  if (
    bestSummary &&
    bestFailed.length > 0 &&
    bestFailed.length <= PARTIAL_FALLBACK_MAX &&
    !onlyShortWordErrors(lastErrors) &&
    !themeFailed.some((f) => isThemeReversalFailure(f.errors))
  ) {
    const patched = applyPlanFallbacks(bestSummary, plan, payload, bestFailed);
    const recheck = validateNarrativeForPlan(patched.summary, plan, payload, survey, {
      lenientShort: true,
      lenientPage: true,
    });
    return {
      narrative: patched.summary,
      reason: recheck.ok ? "ok" : NARRATIVE_FAILURE.VALIDATION_FAILED,
      attempts,
      durationMs: Date.now() - started,
      model,
      narrativeSource: "partial",
      partialReplaced: patched.replacedIds,
      validationErrors: recheck.ok ? undefined : recheck.errors,
      checksPassed: checksPassedFromErrors(recheck.errors),
      retries,
    };
  }

  return {
    narrative: null,
    reason: NARRATIVE_FAILURE.VALIDATION_FAILED,
    attempts,
    durationMs: Date.now() - started,
    model,
    validationErrors: lastErrors,
  };
}