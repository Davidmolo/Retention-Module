import { getPool } from "@/lib/db";
import type { TraitScores } from "../types";
import type { NarrativeSummaryStatus } from "./narrativeFailure";
import { buildWordDrivenNarrativeWithMeta, type WordDrivenNarrativeInput } from "./generate";
import { enqueueNarrativeJob } from "./narrativeQueue";
import { appendNarrativeAttemptLog } from "./narrativeAttemptLog";
import { forceFallbackForTest, isTestSubmission } from "./testSubmission";
import type { NarrativeSummary } from "./types";

async function setNarrativeStatus(
  sessionId: string,
  status: NarrativeSummaryStatus,
  extra?: {
    source?: "grok" | "fallback" | "partial" | null;
    error?: string | null;
    attempts?: number | null;
    durationMs?: number | null;
    model?: string | null;
    summary?: NarrativeSummary | null;
    fallbackReason?: string | null;
  },
): Promise<void> {
  const pool = getPool();
  const fields = ["narrative_status = ?"];
  const values: unknown[] = [status];
  if (status === "pending" || status === "generating") {
    fields.push("narrative_status_started_at = NOW()");
  }
  if (extra?.summary) {
    fields.push("traits_summary_json = ?", "job_behavior_summary_json = ?");
    values.push(JSON.stringify(extra.summary.traitsSummary), JSON.stringify(extra.summary.jobBehaviorSummary));
  }
  if (extra?.source !== undefined) {
    fields.push("narrative_source = ?");
    values.push(extra.source);
  }
  if (extra?.fallbackReason !== undefined) {
    fields.push("narrative_fallback_reason = ?");
    values.push(extra.fallbackReason);
  }
  if (extra?.error !== undefined) {
    fields.push("narrative_error = ?");
    values.push(extra.error);
  }
  if (extra?.attempts !== undefined) {
    fields.push("narrative_attempts = ?");
    values.push(extra.attempts);
  }
  if (extra?.durationMs !== undefined) {
    fields.push("narrative_duration_ms = ?");
    values.push(extra.durationMs);
  }
  if (extra?.model !== undefined) {
    fields.push("narrative_model = ?");
    values.push(extra.model);
  }
  values.push(sessionId);
  await pool.query(`UPDATE culture_survey_sessions SET ${fields.join(", ")} WHERE id = ?`, values);
}

async function sessionIsTest(sessionId: string): Promise<boolean> {
  if (!process.env.DATABASE_URL) return false;
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT first_name, last_name, external_id FROM culture_survey_sessions WHERE id = ? LIMIT 1`,
    [sessionId],
  );
  const row = (rows as { first_name?: string; last_name?: string; external_id?: string }[])[0];
  return isTestSubmission({
    firstName: row?.first_name,
    lastName: row?.last_name,
    externalId: row?.external_id,
  });
}

async function shouldForceFallback(sessionId: string, requested = false): Promise<boolean> {
  if (!requested && process.env.FORCE_FALLBACK_FOR_TEST !== "true") return false;
  const isTest = await sessionIsTest(sessionId);
  if (requested) {
    if (!isTest) {
      throw Object.assign(new Error("Forced fallback is only allowed on a test submission"), { status: 400 });
    }
    return true;
  }
  return forceFallbackForTest(isTest);
}

export async function generateAndPersistNarrative(
  sessionId: string,
  input: WordDrivenNarrativeInput,
  opts?: { forceFallback?: boolean },
): Promise<NarrativeSummary> {
  return enqueueNarrativeJob(async () => {
    await setNarrativeStatus(sessionId, "generating");
    try {
      const forceFallback = await shouldForceFallback(sessionId, opts?.forceFallback === true);
      const built = await buildWordDrivenNarrativeWithMeta(input, {
        surveyId: sessionId,
        forceFallback,
      });
      await setNarrativeStatus(sessionId, "ready", {
        summary: built.summary,
        source: built.source,
        fallbackReason: built.fallbackReason,
        error:
          built.source === "fallback" && built.fallbackReason !== "Forced fallback (test)"
            ? (built.fallbackReason?.split(":")[0] ?? "validation_failed")
            : null,
        attempts: built.attempts ?? null,
        durationMs: built.durationMs ?? null,
        model: built.model ?? null,
      });
      await appendNarrativeAttemptLog(sessionId, {
        attempt: built.attempts ?? 0,
        validationOk: built.validationOk ?? true,
        accepted: built.accepted ?? true,
        checksPassed: built.checksPassed ?? [
          "length",
          "digits",
          "banned terms",
          "name check",
          "negated theme",
          "direction",
          "repeated openings",
        ],
        retries: built.retries,
      });
      return built.summary;
    } catch (err) {
      console.error("[wordSummary] generate", err);
      await setNarrativeStatus(sessionId, "failed", { error: "network_error" });
      throw err;
    }
  });
}

export async function narrativeForSession(session: {
  id: string;
  patternLabel: string | null;
  traitScores: TraitScores | null;
  jobScores: TraitScores | null;
  section1WordIds?: string[];
  section2WordIds?: string[];
  traitsSummary?: string[] | null;
  jobBehaviorSummary?: string[] | null;
  narrativeStatus?: NarrativeSummaryStatus | null;
}): Promise<NarrativeSummary | null> {
  if (session.traitsSummary?.length && session.jobBehaviorSummary?.length) {
    return {
      traitsSummary: session.traitsSummary,
      jobBehaviorSummary: session.jobBehaviorSummary,
    };
  }
  if (session.narrativeStatus === "pending" || session.narrativeStatus === "generating") {
    return null;
  }
  if (!session.traitScores || !session.jobScores || !session.patternLabel) return null;

  return generateAndPersistNarrative(session.id, {
    profilePattern: session.patternLabel,
    traitScores: session.traitScores,
    jobScores: session.jobScores,
    section1WordIds: session.section1WordIds ?? [],
    section2WordIds: session.section2WordIds ?? [],
  });
}

export async function regenerateNarrativeForSession(
  sessionId: string,
  opts?: { forceFallback?: boolean },
): Promise<void> {
  const pool = getPool();
  await pool.query(
    `UPDATE culture_survey_sessions SET
       traits_summary_json = NULL,
       job_behavior_summary_json = NULL,
       narrative_status = 'pending',
       narrative_status_started_at = NOW(),
       narrative_source = NULL,
       narrative_fallback_reason = NULL,
       narrative_error = NULL,
       narrative_rejected_json = NULL
     WHERE id = ?`,
    [sessionId],
  );
  const [rows] = await pool.query(
    `SELECT id, pattern_label, trait_scores_json, job_scores_json, section1_word_ids_json, section2_word_ids_json
     FROM culture_survey_sessions WHERE id = ? AND status = 'complete' LIMIT 1`,
    [sessionId],
  );
  const row = rows[0] as Record<string, unknown> | undefined;
  if (!row?.pattern_label) throw Object.assign(new Error("Survey not found"), { status: 404 });
  const parse = (raw: unknown) => {
    if (raw == null) return null;
    if (typeof raw === "object") return raw;
    return JSON.parse(String(raw));
  };
  return generateAndPersistNarrative(
    sessionId,
    {
      profilePattern: String(row.pattern_label),
      traitScores: parse(row.trait_scores_json) as TraitScores,
      jobScores: parse(row.job_scores_json) as TraitScores,
      section1WordIds: (parse(row.section1_word_ids_json) as string[]) ?? [],
      section2WordIds: (parse(row.section2_word_ids_json) as string[]) ?? [],
    },
    opts,
  );
}