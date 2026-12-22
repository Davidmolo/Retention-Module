import { getPool } from "@/lib/db";
import type { TraitScores } from "../types";
import { buildWordDrivenNarrative, type WordDrivenNarrativeInput } from "./generate";
import type { NarrativeSummary } from "./types";

export async function generateAndPersistNarrative(
  sessionId: string,
  input: WordDrivenNarrativeInput,
): Promise<NarrativeSummary> {
  const narrative = await buildWordDrivenNarrative(input);
  const pool = getPool();
  await pool.query(
    `UPDATE culture_survey_sessions SET
       traits_summary_json = ?,
       job_behavior_summary_json = ?
     WHERE id = ?`,
    [JSON.stringify(narrative.traitsSummary), JSON.stringify(narrative.jobBehaviorSummary), sessionId],
  );
  return narrative;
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