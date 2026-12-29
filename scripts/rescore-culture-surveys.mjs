/**
 * Recompute stored scores for completed XXII-native surveys (skips Culture Index import rows).
 * Uses current ci-inventory.json + ciEngine (v17 when inventory key is v17).
 *
 *   pnpm culture:rescore-surveys           # write to DB
 *   pnpm culture:rescore-surveys -- --dry-run
 */
import nextEnv from "@next/env";
import { createMysqlPool, explainConnectionError } from "./mysql-from-env.mjs";
import { scoreSurveySections, matchPercentForIdeal } from "../lib/culture/scoring.ts";
import { buildWordDrivenNarrativeWithMeta } from "../lib/culture/wordSummary/generate.ts";
import { enqueueNarrativeJob } from "../lib/culture/wordSummary/narrativeQueue.ts";
import { DEFAULT_IDEAL_PROFILE } from "../lib/culture/types.ts";
import { ciInventoryEnabled } from "../lib/culture/ciInventory.ts";

nextEnv.loadEnvConfig(process.cwd());

function parseJson(raw, fallback) {
  if (raw == null || raw === "") return fallback;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function label(row) {
  const name = [row.first_name, row.last_name].filter(Boolean).join(" ");
  return name || row.id;
}

async function idealFor(pool, positionId) {
  const [rows] = await pool.query(
    "SELECT ideal_profile_json FROM culture_positions WHERE id = ? LIMIT 1",
    [positionId],
  );
  const row = rows[0];
  if (!row) return null;
  return parseJson(row.ideal_profile_json, { ...DEFAULT_IDEAL_PROFILE });
}

async function main() {
  if (!ciInventoryEnabled()) {
    console.error("Missing data/culture/ci-inventory.json. Run: pnpm culture:build-inventory");
    process.exit(1);
  }

  const dryRun = process.argv.includes("--dry-run");
  const pool = createMysqlPool();

  const [rows] = await pool.query(
    `SELECT id, first_name, last_name, pattern_label, job_pattern_label,
            section1_word_ids_json, section2_word_ids_json, position_ids_json,
            import_source, external_id
     FROM culture_survey_sessions
     WHERE status = 'complete'
       AND (import_source IS NULL OR import_source <> 'culture_index')
       AND section1_word_ids_json IS NOT NULL
       AND section1_word_ids_json NOT IN ('[]', 'null')`,
  );

  let updated = 0;
  let skipped = 0;

  for (const row of rows) {
    const s1 = parseJson(row.section1_word_ids_json, []);
    const s2 = parseJson(row.section2_word_ids_json, []);
    if (!Array.isArray(s1) || s1.length === 0) {
      skipped += 1;
      continue;
    }

    const scored = scoreSurveySections(s1, Array.isArray(s2) ? s2 : []);
    const positionIds = parseJson(row.position_ids_json, []);
    const matches = [];
    if (Array.isArray(positionIds)) {
      for (const pid of positionIds) {
        const ideal = await idealFor(pool, pid);
        if (!ideal) continue;
        matches.push({
          positionId: pid,
          matchPercent: matchPercentForIdeal(
            scored.traitScores,
            scored.jobScores,
            ideal,
          ),
        });
      }
    }

    const patternChanged =
      row.pattern_label !== scored.patternLabel ||
      row.job_pattern_label !== (scored.jobPatternLabel ?? null);

    console.log(
      `${label(row)}: ${row.pattern_label ?? "—"} → ${scored.patternLabel}` +
        (scored.jobPatternLabel
          ? ` | job ${row.job_pattern_label ?? "—"} → ${scored.jobPatternLabel}`
          : "") +
        ` | trait EU ${scored.traitScores.EU} job EU ${scored.jobScores.EU}` +
        (patternChanged ? " *pattern*" : ""),
    );

    if (dryRun) continue;

    let traitsSummaryJson = null;
    let jobBehaviorSummaryJson = null;
    let narrativeSource = null;
    let narrativeFallbackReason = null;
    let narrativeStatus = null;
    let narrativeAttempts = null;
    let narrativeError = null;
    let narrativeDurationMs = null;
    let narrativeModel = null;
    try {
      const built = await enqueueNarrativeJob(() =>
        buildWordDrivenNarrativeWithMeta({
          profilePattern: scored.patternLabel,
          traitScores: scored.traitScores,
          jobScores: scored.jobScores,
          section1WordIds: s1,
          section2WordIds: Array.isArray(s2) ? s2 : [],
        }),
      );
      traitsSummaryJson = JSON.stringify(built.summary.traitsSummary);
      jobBehaviorSummaryJson = JSON.stringify(built.summary.jobBehaviorSummary);
      narrativeSource = built.source;
      narrativeFallbackReason = built.fallbackReason;
      narrativeStatus = "ready";
      narrativeAttempts = built.attempts ?? null;
      narrativeError =
        built.source === "fallback" ? (built.fallbackReason?.split(":")[0] ?? "validation_failed") : null;
      narrativeDurationMs = built.durationMs ?? null;
      narrativeModel = built.model ?? null;
    } catch (err) {
      console.error(`[rescore] narrative ${row.id}:`, err);
    }

    await pool.query(
      `UPDATE culture_survey_sessions SET
         trait_scores_json = ?,
         job_scores_json = ?,
         pattern_key = ?,
         pattern_label = ?,
         job_pattern_key = ?,
         job_pattern_label = ?,
         trait_arrow = ?,
         job_arrow = ?,
         avoidant = ?,
         matches_json = ?,
         traits_summary_json = ?,
         job_behavior_summary_json = ?,
         narrative_source = ?,
         narrative_fallback_reason = ?,
         narrative_status = ?,
         narrative_attempts = ?,
         narrative_error = ?,
         narrative_duration_ms = ?,
         narrative_model = ?,
         narrative_status_started_at = NOW()
       WHERE id = ?`,
      [
        JSON.stringify(scored.traitScores),
        JSON.stringify(scored.jobScores),
        scored.patternKey,
        scored.patternLabel,
        scored.jobPatternKey ?? null,
        scored.jobPatternLabel ?? null,
        scored.traitArrow ?? null,
        scored.jobArrow ?? null,
        scored.avoidant ? 1 : 0,
        JSON.stringify(matches),
        traitsSummaryJson,
        jobBehaviorSummaryJson,
        narrativeSource,
        narrativeFallbackReason,
        narrativeStatus,
        narrativeAttempts,
        narrativeError,
        narrativeDurationMs,
        narrativeModel,
        row.id,
      ],
    );
    updated += 1;
  }

  console.log(
    dryRun
      ? `Dry run: ${rows.length} session(s) would be rescored (${skipped} skipped, no word picks).`
      : `Done: ${updated} rescored, ${skipped} skipped, ${rows.length - updated - skipped} unchanged count.`,
  );
  await pool.end();
}

main().catch((err) => {
  explainConnectionError(err);
  console.error(err);
  process.exit(1);
});