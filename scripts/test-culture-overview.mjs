import nextEnv from "@next/env";
import { createMysqlPool, explainConnectionError } from "./mysql-from-env.mjs";

nextEnv.loadEnvConfig(process.cwd());

async function main() {
  const pool = createMysqlPool();
  const companySlug = process.env.CULTURE_COMPANY_SLUG?.trim() || "xxii-century";
  const [companies] = await pool.query(
    "SELECT id FROM culture_companies WHERE slug = ? LIMIT 1",
    [companySlug],
  );
  const cid = companies[0]?.id;
  if (!cid) {
    console.error("No culture company:", companySlug);
    process.exit(1);
  }

  const start = Date.now();
  const [[patternRows], [kpiRows], [positionRows], [recentRows], [positionIdRows], [orgRows], [userRows]] =
    await Promise.all([
      pool.query(
        `SELECT pattern_label AS label, COUNT(*) AS count
         FROM culture_survey_sessions
         WHERE company_id = ? AND status = 'complete' AND pattern_label IS NOT NULL
         GROUP BY pattern_label ORDER BY count DESC`,
        [cid],
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*) FROM culture_positions WHERE company_id = ? AND status IN ('open','new')) AS open_positions,
           (SELECT COUNT(*) FROM culture_invitations WHERE company_id = ? AND status IN ('pending','opened')) AS pending_invitations,
           (SELECT COUNT(*) FROM culture_survey_sessions WHERE company_id = ? AND status = 'complete') AS completed_surveys`,
        [cid, cid, cid],
      ),
      pool.query(
        `SELECT COUNT(*) AS c FROM culture_positions WHERE company_id = ? AND status IN ('open','new')`,
        [cid],
      ),
      pool.query(
        `SELECT COUNT(*) AS c FROM culture_survey_sessions WHERE company_id = ? AND status = 'complete'`,
        [cid],
      ),
      pool.query(
        `SELECT position_ids_json FROM culture_survey_sessions WHERE company_id = ? AND status = 'complete'`,
        [cid],
      ),
      pool.query(
        `SELECT id, name FROM culture_org_charts WHERE company_id = ? LIMIT 4`,
        [cid],
      ),
      pool.query(
        `SELECT id, name FROM culture_portal_users WHERE company_id = ? LIMIT 4`,
        [cid],
      ),
    ]);

  console.log("overview queries ok", Date.now() - start, "ms");
  console.log({
    patterns: patternRows.length,
    kpis: kpiRows[0],
    positions: positionRows[0],
    surveys: recentRows[0],
    sessionRows: positionIdRows.length,
    orgCharts: orgRows.length,
    users: userRows.length,
  });
  await pool.end();
}

main().catch((e) => {
  explainConnectionError(e);
  console.error(e.code, e.message);
  process.exit(1);
});