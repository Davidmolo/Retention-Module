import { getPool } from "@/lib/db";

export type NarrativeAttemptEntry = {
  surveyId?: string;
  attempt: number;
  httpStatus?: number;
  durationMs?: number;
  finishReason?: string;
  reason?: string;
  validationOk?: boolean;
  errors?: string[];
  tokens?: { completion_tokens?: number; prompt_tokens?: number };
  rejectedOutput?: string;
};

const MAX_REJECTED_STORE = 16_000;

export function logNarrativeAttempt(entry: NarrativeAttemptEntry): void {
  const safe = { ...entry };
  delete (safe as { rejectedOutput?: string }).rejectedOutput;
  console.info("[wordSummary] attempt", JSON.stringify(safe));
}

export async function persistNarrativeRejected(
  sessionId: string,
  rejectedOutput: string,
): Promise<void> {
  if (!sessionId || !rejectedOutput.trim()) return;
  const pool = getPool();
  await pool.query(
    `UPDATE culture_survey_sessions SET narrative_rejected_json = ? WHERE id = ?`,
    [rejectedOutput.slice(0, MAX_REJECTED_STORE), sessionId],
  );
}