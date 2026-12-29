import type { NarrativePlan } from "./narrativePlan";
import { PLAN_SYSTEM_PROMPT, planRetryUserPrompt, planUserPrompt } from "./promptPlan";
import type { SummaryPayload, SurveyResult } from "./types";
import type { NarrativeSummary } from "./types";
import { NARRATIVE_FAILURE, failureFromHttpStatus } from "./narrativeFailure";
import type { LlmNarrativeResult } from "./llmResult";
import {
  logNarrativeAttempt,
  persistNarrativeRejected,
  type NarrativeAttemptEntry,
} from "./narrativeAttemptLog";
import { validateNarrativeForPlan } from "./validator";

const XAI_CHAT_URL = "https://api.x.ai/v1/chat/completions";
const TRANSPORT_RETRIES = 2;
const TRANSPORT_DELAYS_MS = [2000, 8000];
const VALIDATION_ATTEMPTS = 2;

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
    if (!Array.isArray(o.traitsSummary) || !Array.isArray(o.jobBehaviorSummary)) return null;
    const traitRows = o.traitsSummary.map((p) => ({
      id: String(p.id ?? "").trim(),
      text: String(p.text ?? "").trim(),
    }));
    const jobRows = o.jobBehaviorSummary.map((p) => ({
      id: String(p.id ?? "").trim(),
      text: String(p.text ?? "").trim(),
    }));
    if (traitRows.some((r) => !r.id || !r.text) || jobRows.some((r) => !r.id || !r.text)) return null;
    return { traitRows, jobRows };
  } catch {
    return null;
  }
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

export type PlanLlmMeta = {
  attempts: number;
  durationMs: number;
  model: string;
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
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: PLAN_SYSTEM_PROMPT },
    { role: "user", content: planUserPrompt(plan) },
  ];

  let lastErrors: string[] = [];
  let lastRaw = "";

  for (let valAttempt = 0; valAttempt < VALIDATION_ATTEMPTS; valAttempt++) {
    attempts += 1;
    try {
      const body = JSON.stringify({
        model,
        temperature: 0.3,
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
        const text = await res.text();
        const reason =
          res.status === 400
            ? NARRATIVE_FAILURE.HTTP_ERROR
            : failureFromHttpStatus(res.status);
        logNarrativeAttempt({
          surveyId: opts?.surveyId,
          attempt: attempts,
          httpStatus: res.status,
          durationMs,
          reason,
        });
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          return { narrative: null, reason, attempts, durationMs, model, validationErrors: lastErrors };
        }
        return { narrative: null, reason, attempts, durationMs, model, validationErrors: lastErrors };
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string }; finish_reason?: string }[];
        usage?: { completion_tokens?: number; prompt_tokens?: number };
      };
      const choice = data.choices?.[0];
      const raw = choice?.message?.content;
      const finish = choice?.finish_reason;
      if (!raw) {
        return {
          narrative: null,
          reason: NARRATIVE_FAILURE.INVALID_JSON,
          attempts,
          durationMs,
          model,
        };
      }
      if (finish === "length") {
        logNarrativeAttempt({ surveyId: opts?.surveyId, attempt: attempts, reason: NARRATIVE_FAILURE.TRUNCATED });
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
        return {
          narrative: null,
          reason: NARRATIVE_FAILURE.INVALID_JSON,
          attempts,
          durationMs,
          model,
        };
      }

      const traitIds = plan.traitsSummary.map((p) => p.id);
      const jobIds = plan.jobBehaviorSummary.map((p) => p.id);
      const idMismatch: string[] = [];
      parsed.traitRows.forEach((row, i) => {
        if (row.id !== traitIds[i]) idMismatch.push(`traitsSummary[${i}] id ${row.id} expected ${traitIds[i]}`);
      });
      parsed.jobRows.forEach((row, i) => {
        if (row.id !== jobIds[i]) idMismatch.push(`jobBehaviorSummary[${i}] id ${row.id} expected ${jobIds[i]}`);
      });
      if (idMismatch.length) {
        lastErrors = idMismatch;
        messages.push({ role: "assistant", content: raw });
        messages.push({ role: "user", content: planRetryUserPrompt(idMismatch, raw) });
        continue;
      }

      const summary: NarrativeSummary = {
        traitsSummary: parsed.traitRows.map((r) => r.text),
        jobBehaviorSummary: parsed.jobRows.map((r) => r.text),
      };
      const check = validateNarrativeForPlan(summary, plan, payload, survey);
      lastErrors = check.errors;
      logNarrativeAttempt({
        surveyId: opts?.surveyId,
        attempt: attempts,
        durationMs,
        finishReason: finish,
        tokens: data.usage,
        validationOk: check.ok,
        errors: check.errors.slice(0, 5),
        rejectedOutput: check.ok ? undefined : raw,
      });
      if (!check.ok && opts?.surveyId) {
        await persistNarrativeRejected(opts.surveyId, raw);
      }

      if (check.ok) {
        return {
          narrative: summary,
          reason: "ok",
          attempts,
          durationMs,
          model,
        };
      }

      messages.push({ role: "assistant", content: raw });
      messages.push({ role: "user", content: planRetryUserPrompt(check.errors, raw) });
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      const reason = timedOut ? NARRATIVE_FAILURE.TIMEOUT : NARRATIVE_FAILURE.NETWORK_ERROR;
      console.error("[wordSummary] grok fetch", err);
      logNarrativeAttempt({
        surveyId: opts?.surveyId,
        attempt: attempts,
        reason,
        rejectedOutput: lastRaw,
      });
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

  return {
    narrative: null,
    reason: NARRATIVE_FAILURE.VALIDATION_FAILED,
    attempts,
    durationMs: Date.now() - started,
    model,
    validationErrors: lastErrors,
  };
}