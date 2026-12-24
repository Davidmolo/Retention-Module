import type { SummaryPayload } from "./types";
import type { NarrativeSummary } from "./types";
import {
  WORD_SUMMARY_SYSTEM_PROMPT,
  wordSummaryRetryUserPrompt,
  wordSummaryUserPrompt,
} from "./prompts";
import { validateNarrativeSummary } from "./validator";

const XAI_CHAT_URL = "https://api.x.ai/v1/chat/completions";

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

async function chatJson(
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

export async function generateNarrativeViaLlm(
  profilePattern: string,
  payload: SummaryPayload,
): Promise<NarrativeSummary | null> {
  const cfg = resolveCultureLlmEnv();
  if (!cfg) return null;

  const firstRaw = await chatJson(wordSummaryUserPrompt(profilePattern, payload), cfg);
  if (firstRaw) {
    const first = parseSummaryJson(firstRaw);
    if (first && validateNarrativeSummary(first).ok) return first;
  }

  const firstParsed = firstRaw ? parseSummaryJson(firstRaw) : null;
  const errors = firstParsed
    ? validateNarrativeSummary(firstParsed).errors
    : ["No valid JSON response"];
  const retryRaw = await chatJson(wordSummaryRetryUserPrompt(errors), cfg);
  if (!retryRaw) return null;
  const retry = parseSummaryJson(retryRaw);
  if (!retry || !validateNarrativeSummary(retry).ok) return null;
  return retry;
}