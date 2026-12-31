import { getPool } from "@/lib/db";
import type { TraitScores } from "../types";
import { NARRATIVE_FAILURE } from "./narrativeFailure";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { generateAndPersistNarrative } from "./narrativeStore";
import type { WordDrivenNarrativeInput } from "./generate";

const STALL_MS = Math.max(60_000, Number(process.env.CULTURE_NARRATIVE_STALL_MS) || 5 * 60_000);

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw === "object") return raw as T;
  try {
    return JSON.parse(String(raw)) as T;
  } catch {
    return fallback;
  }
}

/** Mantas §2.8 — requeue stalled pending/generating jobs once, then template fallback via store. */
export async function recoverStalledCultureNarratives(): Promise<number> {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT id, pattern_label, trait_scores_json, job_scores_json,
            section1_word_ids_json, section2_word_ids_json, narrative_stall_requeues
     FROM culture_survey_sessions
     WHERE status = 'complete'
       AND narrative_status IN ('pending', 'generating')
       AND narrative_status_started_at IS NOT NULL
       AND narrative_status_started_at < DATE_SUB(NOW(), INTERVAL ? SECOND)`,
    [Math.floor(STALL_MS / 1000)],
  );

  let handled = 0;
  for (const row of rows as Record<string, unknown>[]) {
    const id = String(row.id);
    const requeues = Number(row.narrative_stall_requeues ?? 0);
    const input: WordDrivenNarrativeInput = {
      profilePattern: String(row.pattern_label),
      traitScores: parseJson(row.trait_scores_json, {}) as TraitScores,
      jobScores: parseJson(row.job_scores_json, {}) as TraitScores,
      section1WordIds: parseJson(row.section1_word_ids_json, []),
      section2WordIds: parseJson(row.section2_word_ids_json, []),
    };

    if (requeues >= 1) {
      const survey = surveyResultFrom(input);
      const summary = fallbackSummaryForPlan(buildNarrativePlan(survey), buildSummaryPayload(survey));
      await pool.query(
        `UPDATE culture_survey_sessions SET
           traits_summary_json = ?,
           job_behavior_summary_json = ?,
           narrative_status = 'ready',
           narrative_source = 'fallback',
           narrative_fallback_reason = ?,
           narrative_error = ?
         WHERE id = ?`,
        [
          JSON.stringify(summary.traitsSummary),
          JSON.stringify(summary.jobBehaviorSummary),
          NARRATIVE_FAILURE.JOB_LOST,
          NARRATIVE_FAILURE.JOB_LOST,
          id,
        ],
      );
      handled += 1;
      continue;
    }

    await pool.query(
      `UPDATE culture_survey_sessions SET narrative_stall_requeues = 1, narrative_status = 'pending', narrative_status_started_at = NOW()
       WHERE id = ?`,
      [id],
    );

    void generateAndPersistNarrative(id, {
      ...input,
    }).catch((err) => console.error("[culture] stall recovery", id, err));

    handled += 1;
  }
  return handled;
}