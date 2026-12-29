import type { SummaryPayload } from "./types";
import type { NarrativeSummary } from "./types";
import {
  WORD_SUMMARY_SYSTEM_PROMPT,
  wordSummaryRetryUserPrompt,
  wordSummaryUserPrompt,
} from "./prompts";
import { buildPsychometricGuide } from "./shiftFacts";
import type { SurveyResult } from "./types";
import { LLM_SKIP, type LlmNarrativeResult } from "./llmResult";
import { validateNarrativeForSurvey, validateNarrativeSummary } from "./validator";

const XAI_CHAT_URL = "https://api.x.ai/v1/chat/completions";
const GROK_VALIDATION_ATTEMPTS = 2;

function grokPauseMs(): number {
  return Math.max(2000, Number(process.env.CULTURE_GROK_429_PAUSE_MS) || 8000);
}

async function fetchGrokWithRateLimitRetry(
  url: string,
  init: RequestInit,
): Promise<Response> {
  let res = await fetch(url, init);
  const retryable = res.status === 429 || res.status >= 500;
  if (retryable) {
    const pause = res.status === 429 ? grokPauseMs() : 3000;
    console.warn(`[wordSummary] grok HTTP ${res.status}; pausing ${pause}ms before one retry`);
    await new Promise((r) => setTimeout(r, pause));
    res = await fetch(url, init);
  }
  return res;
}

const NARRATIVE_JSON_SCHEMA = {
  name: "xxii_narrative_summary",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["traitsSummary", "jobBehaviorSummary"],
    properties: {
      traitsSummary: { type: "array", items: { type: "string" } },
      jobBehaviorSummary: { type: "array", items: { type: "string" } },
    },
  },
} as const;

type LlmCfg = { url: string; key: string; model: string; maxTokens: number };

/** Paste the same xAI key as FMS (Settings → Grok AI) into `XAI_API_KEY` on this app. */
function resolveCultureLlmEnv(): LlmCfg | null {
  if (process.env.CULTURE_SUMMARY_SKIP_LLM === "1") return null;
  const modelOverride = process.env.CULTURE_SUMMARY_MODEL?.trim();
  const maxTokens = Math.max(512, Number(process.env.CULTURE_SUMMARY_MAX_TOKENS) || 2048);

  const xaiKey = process.env.XAI_API_KEY?.trim();
  if (xaiKey) {
    return {
      key: xaiKey,
      url: process.env.XAI_API_URL?.trim() || XAI_CHAT_URL,
      model: modelOverride || process.env.XAI_MODEL?.trim() || "grok-4.3",
      maxTokens,
    };
  }
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    return {
      key: openaiKey,
      url: "https://api.openai.com/v1/chat/completions",
      model: modelOverride || process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      maxTokens,
    };
  }
  return null;
}

function grokTimeoutMs(): number {
  return Math.max(20_000, Number(process.env.XAI_REQUEST_TIMEOUT_MS) || 90_000);
}

function parseSummaryJson(raw: string): NarrativeSummary | null {
  const trimmed = raw.trim().replace(/^```json\s*/i, "").replace(/```\s*$/i, "");
  try {
    const o = JSON.parse(trimmed) as NarrativeSummary;
    if (!Array.isArray(o.traitsSummary) || !Array.isArray(o.jobBehaviorSummary)) return null;
    return {
      traitsSummary: o.traitsSummary.map((p) => String(p).trim()).filter(Boolean),
      jobBehaviorSummary: o.jobBehaviorSummary.map((p) => String(p).trim()).filter(Boolean),
    };
  } catch {
    return null;
  }
}

async function callGrokChat(
  systemPrompt: string,
  userPrompt: string,
  validate: (out: NarrativeSummary) => string[],
): Promise<LlmNarrativeResult> {
  const apiKey = process.env.XAI_API_KEY?.trim();
  const model =
    process.env.CULTURE_SUMMARY_MODEL?.trim() || process.env.XAI_MODEL?.trim() || "grok-4.3";
  if (!apiKey || !model) {
    return { narrative: null, reason: LLM_SKIP.NO_CONFIG };
  }

  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  let lastErrors: string[] = [];

  for (let attempt = 0; attempt < GROK_VALIDATION_ATTEMPTS; attempt++) {
    try {
      const body = JSON.stringify({
        model,
        temperature: 0.4,
        messages,
        response_format: {
          type: "json_schema",
          json_schema: NARRATIVE_JSON_SCHEMA,
        },
      });
      const url = process.env.XAI_API_URL?.trim() || XAI_CHAT_URL;
      const init: RequestInit = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal: AbortSignal.timeout(grokTimeoutMs()),
        body,
      };
      const res = await fetchGrokWithRateLimitRetry(url, init);

      if (!res.ok) {
        const body = await res.text();
        console.error("[wordSummary] grok", res.status, body);
        return { narrative: null, reason: `${LLM_SKIP.GROK_HTTP}:${res.status}` };
      }
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = data?.choices?.[0]?.message?.content;
      if (!raw) {
        return { narrative: null, reason: LLM_SKIP.GROK_EMPTY };
      }

      const parsed = parseSummaryJson(raw);
      if (!parsed) {
        return { narrative: null, reason: LLM_SKIP.GROK_PARSE };
      }
      const errors = validate(parsed);
      lastErrors = errors;
      if (errors.length === 0) return { narrative: parsed, reason: "ok" };

      messages.push({ role: "assistant", content: raw });
      messages.push({
        role: "user",
        content: `Fix these validation issues and return valid JSON only:\n- ${errors.join("\n- ")}`,
      });
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      console.error("[wordSummary] grok fetch", err);
      return {
        narrative: null,
        reason: timedOut ? LLM_SKIP.GROK_TIMEOUT : LLM_SKIP.GROK_HTTP,
        validationErrors: lastErrors.length ? lastErrors : undefined,
      };
    }
  }

  return {
    narrative: null,
    reason: LLM_SKIP.VALIDATION,
    validationErrors: lastErrors,
  };
}

/** xAI chat/completions (OpenAI-compatible) with strict JSON schema and validator-driven retry. */
export async function generateGrokNarrative(
  systemPrompt: string,
  userPrompt: string,
  validate: (out: NarrativeSummary) => string[],
  fallback: () => NarrativeSummary,
): Promise<NarrativeSummary> {
  const attempt = await callGrokChat(systemPrompt, userPrompt, validate);
  return attempt.narrative ?? fallback();
}

async function chatJsonOpenAi(
  user: string,
  cfg: LlmCfg,
  system = WORD_SUMMARY_SYSTEM_PROMPT,
): Promise<string | null> {
  const timeoutMs = Math.max(5000, Number(process.env.XAI_REQUEST_TIMEOUT_MS) || 90_000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res: Response;
  try {
    res = await fetch(cfg.url, {
      method: "POST",
      signal: controller.signal,
      headers: { Authorization: `Bearer ${cfg.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.25,
        max_tokens: cfg.maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
  } catch (err) {
    console.error("[wordSummary] llm fetch", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    console.error("[wordSummary] llm", res.status, await res.text());
    return null;
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content?.trim() || null;
}

function isXaiCfg(cfg: LlmCfg): boolean {
  return cfg.url.includes("api.x.ai");
}

export async function generateNarrativeViaLlm(
  profilePattern: string,
  payload: SummaryPayload,
  survey: SurveyResult,
): Promise<LlmNarrativeResult> {
  const cfg = resolveCultureLlmEnv();
  if (!cfg) return { narrative: null, reason: LLM_SKIP.NO_CONFIG };

  const guide = buildPsychometricGuide(survey);
  const userPrompt = wordSummaryUserPrompt(profilePattern, payload, guide);
  const validate = (out: NarrativeSummary) =>
    validateNarrativeForSurvey(out, payload, survey).errors;

  if (isXaiCfg(cfg)) {
    return callGrokChat(WORD_SUMMARY_SYSTEM_PROMPT, userPrompt, validate);
  }

  const firstRaw = await chatJsonOpenAi(userPrompt, cfg);
  if (firstRaw) {
    const first = parseSummaryJson(firstRaw);
    if (first && validateNarrativeForSurvey(first, payload, survey).ok) {
      return { narrative: first, reason: "ok" };
    }
  }

  const firstParsed = firstRaw ? parseSummaryJson(firstRaw) : null;
  const errors = firstParsed
    ? validateNarrativeForSurvey(firstParsed, payload, survey).errors
    : ["No valid JSON response"];
  const retryRaw = await chatJsonOpenAi(wordSummaryRetryUserPrompt(errors), cfg);
  if (!retryRaw) return { narrative: null, reason: LLM_SKIP.OPENAI_FAIL, validationErrors: errors };
  const retry = parseSummaryJson(retryRaw);
  if (!retry || !validateNarrativeForSurvey(retry, payload, survey).ok) {
    return {
      narrative: null,
      reason: LLM_SKIP.VALIDATION,
      validationErrors: retry
        ? validateNarrativeForSurvey(retry, payload, survey).errors
        : errors,
    };
  }
  return { narrative: retry, reason: "ok" };
}