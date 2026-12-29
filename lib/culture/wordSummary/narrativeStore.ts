import { getPool } from "@/lib/db";
import type { TraitScores } from "../types";
import { buildWordDrivenNarrativeWithMeta, type WordDrivenNarrativeInput } from "./generate";
import { enqueueNarrativeJob } from "./narrativeQueue";
import type { NarrativeSummary } from "./types";

export async function generateAndPersistNarrative(
  sessionId: string,
  input: WordDrivenNarrativeInput,
): Promise<NarrativeSummary> {
  return enqueueNarrativeJob(async () => {
    const built = await buildWordDrivenNarrativeWithMeta(input);
    const pool = getPool();
    await pool.query(
      `UPDATE culture_survey_sessions SET
         traits_summary_json = ?,
         job_behavior_summary_json = ?,
         narrative_source = ?,
         narrative_fallback_reason = ?
       WHERE id = ?`,
      [
        JSON.stringify(built.summary.traitsSummary),
        JSON.stringify(built.summary.jobBehaviorSummary),
        built.source,
        built.fallbackReason,
        sessionId,
      ],
    );
    return built.summary;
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
}): Promise<NarrativeSummary | null> {
  if (session.traitsSummary?.length && session.jobBehaviorSummary?.length) {
    return {
      traitsSummary: session.traitsSummary,
      jobBehaviorSummary: session.jobBehaviorSummary,
    };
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