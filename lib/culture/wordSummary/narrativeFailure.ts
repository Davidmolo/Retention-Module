/** Fixed failure reasons for admin + logs (Mantas V11 brief §1.3). */
export const NARRATIVE_FAILURE = {
  TIMEOUT: "timeout",
  RATE_LIMITED: "rate_limited",
  HTTP_ERROR: "http_error",
  NETWORK_ERROR: "network_error",
  TRUNCATED: "truncated",
  INVALID_JSON: "invalid_json",
  VALIDATION_FAILED: "validation_failed",
  JOB_LOST: "job_lost",
  MISSING_API_KEY: "missing_api_key",
} as const;

export type NarrativeFailureCode = (typeof NARRATIVE_FAILURE)[keyof typeof NARRATIVE_FAILURE];

export type NarrativeSummaryStatus = "pending" | "generating" | "ready" | "failed";

export function failureFromHttpStatus(status: number): NarrativeFailureCode {
  if (status === 401 || status === 403) return NARRATIVE_FAILURE.MISSING_API_KEY;
  if (status === 429) return NARRATIVE_FAILURE.RATE_LIMITED;
  return NARRATIVE_FAILURE.HTTP_ERROR;
}