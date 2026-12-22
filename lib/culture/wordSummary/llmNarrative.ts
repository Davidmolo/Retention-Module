import type { SummaryPayload } from "./types";
import type { NarrativeSummary } from "./types";
import {
  WORD_SUMMARY_SYSTEM_PROMPT,
  wordSummaryRetryUserPrompt,
  wordSummaryUserPrompt,
} from "./prompts";
import { validateNarrativeSummary } from "./validator";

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

async function chatJson(user: string, system = WORD_SUMMARY_SYSTEM_PROMPT): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  const model = process.env.CULTURE_SUMMARY_MODEL?.trim() || process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature: 0.25,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    console.error("[wordSummary] openai", res.status, await res.text());
    return null;
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content?.trim() || null;
}

export async function generateNarrativeViaLlm(
  profilePattern: string,
  payload: SummaryPayload,
): Promise<NarrativeSummary | null> {
  if (process.env.CULTURE_SUMMARY_SKIP_LLM === "1") return null;

  const firstRaw = await chatJson(wordSummaryUserPrompt(profilePattern, payload));
  if (firstRaw) {
    const first = parseSummaryJson(firstRaw);
    if (first && validateNarrativeSummary(first).ok) return first;
  }

  const firstParsed = firstRaw ? parseSummaryJson(firstRaw) : null;
  const errors = firstParsed
    ? validateNarrativeSummary(firstParsed).errors
    : ["No valid JSON response"];
  const retryRaw = await chatJson(wordSummaryRetryUserPrompt(errors));
  if (!retryRaw) return null;
  const retry = parseSummaryJson(retryRaw);
  if (!retry || !validateNarrativeSummary(retry).ok) return null;
  return retry;
}