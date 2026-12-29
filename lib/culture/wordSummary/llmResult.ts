import type { NarrativeSummary } from "./types";

export type LlmNarrativeResult = {
  narrative: NarrativeSummary | null;
  /** Machine-readable reason when narrative is null. */
  reason: string;
  validationErrors?: string[];
};

export const LLM_SKIP = {
  NO_CONFIG: "no_llm_config",
  GROK_HTTP: "grok_http_error",
  GROK_EMPTY: "grok_empty_response",
  GROK_PARSE: "grok_invalid_json",
  GROK_TIMEOUT: "grok_timeout",
  VALIDATION: "validation_failed",
  OPENAI_FAIL: "openai_failed",
} as const;