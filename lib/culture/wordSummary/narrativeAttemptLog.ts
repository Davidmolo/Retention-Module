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

export async function persistNarrativePlan(sessionId: string, planJson: string): Promise<void> {
  if (!sessionId || !process.env.DATABASE_URL) return;
  const pool = getPool();
  await pool.query(`UPDATE culture_survey_sessions SET narrative_plan_json = ? WHERE id = ?`, [
    planJson.slice(0, MAX_REJECTED_STORE),
    sessionId,
  ]);
}

export type StoredNarrativeAttempt = {
  attempt: number;
  validationOk?: boolean;
  accepted?: boolean;
  errors?: string[];
  rejectedJson?: string;
  reason?: string;
  httpStatus?: number;
  checksPassed?: string[];
  retries?: { id: string; check: string; passed: boolean; before?: string; after?: string }[];
  paragraphId?: string;
  check?: string;
  passed?: boolean;
  before?: string;
  after?: string;
};

export function mergeAttemptLog(
  list: StoredNarrativeAttempt[],
  entry: StoredNarrativeAttempt,
): StoredNarrativeAttempt[] {
  const next = [...list];
  const last = next[next.length - 1];
  if (last && last.attempt === entry.attempt) next[next.length - 1] = { ...last, ...entry };
  else next.push(entry);
  return next;
}

export async function appendNarrativeAttemptLog(
  sessionId: string,
  entry: StoredNarrativeAttempt,
): Promise<void> {
  if (!sessionId || !process.env.DATABASE_URL) return;
  const pool = getPool();
  const [rows] = await pool.query<{ narrative_attempts_json: string | null }[]>(
    `SELECT narrative_attempts_json FROM culture_survey_sessions WHERE id = ?`,
    [sessionId],
  );
  const row = rows[0];
  let list: StoredNarrativeAttempt[] = [];
  try {
    list = row?.narrative_attempts_json ? JSON.parse(row.narrative_attempts_json) : [];
  } catch {
    list = [];
  }
  list = mergeAttemptLog(list, entry);
  await pool.query(`UPDATE culture_survey_sessions SET narrative_attempts_json = ? WHERE id = ?`, [
    JSON.stringify(list),
    sessionId,
  ]);
}
