/**
 * Demo data for client UAT — positions, completed surveys (charts), sample invitation.
 *
 *   pnpm culture:seed-demo
 */
import { randomBytes } from "node:crypto";
import nextEnv from "@next/env";
import { nanoid } from "nanoid";
import { createMysqlPool, explainConnectionError } from "./mysql-from-env.mjs";

nextEnv.loadEnvConfig(process.cwd());

const trait = (A, B, C, D, L, I, EU) =>
  JSON.stringify({ A, B, C, D, L, I, EU });

async function main() {
  const pool = createMysqlPool();

  const slug = process.env.CULTURE_COMPANY_SLUG?.trim() || "xxii-century";
  const [companies] = await pool.query(
    "SELECT id FROM culture_companies WHERE slug = ? LIMIT 1",
    [slug],
  );
  const companyId = companies[0]?.id;
  if (!companyId) {
    console.error("Run pnpm db:migrate first.");
    process.exit(1);
  }

  const positions = [
    {
      title: "Dispatcher",
      description: "Route planning and driver coordination.",
      patternKey: "connector",
      scores: { A: 5, B: 8, C: 6, D: 5, L: 5, I: 6 },
    },
    {
      title: "Recruiter",
      description: "Driver recruiting and outreach.",
      patternKey: "driver",
      scores: { A: 8, B: 6, C: 7, D: 4, L: 5, I: 5 },
    },
  ];

  const positionIds = [];
  for (const p of positions) {
    const [existing] = await pool.query(
      `SELECT id FROM culture_positions WHERE company_id = ? AND title = ? LIMIT 1`,
      [companyId, p.title],
    );
    const ideal = {
      patternKey: p.patternKey,
      euMin: 20,
      euMax: 45,
      axisScores: p.scores,
    };
    if (existing[0]) {
      positionIds.push(existing[0].id);
      await pool.query(
        `UPDATE culture_positions SET description = ?, status = 'open', ideal_profile_json = ? WHERE id = ?`,
        [p.description, JSON.stringify(ideal), existing[0].id],
      );
    } else {
      const id = nanoid();
      const posSlug = p.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      await pool.query(
        `INSERT INTO culture_positions
         (id, company_id, slug, title, description, status, ideal_profile_json)
         VALUES (?, ?, ?, ?, ?, 'open', ?)`,
        [id, companyId, posSlug, p.title, p.description, JSON.stringify(ideal)],
      );
      positionIds.push(id);
    }
    console.log("position", p.title);
  }

  const demos = [
    {
      firstName: "Alex",
      lastName: "Rivera",
      email: "alex.rivera@example.com",
      patternLabel: "Connector",
      patternKey: "connector",
      trait: trait(5, 8, 6, 5, 5, 6, 32),
      job: trait(4, 7, 5, 6, 6, 5, 30),
      positionIdx: 0,
      match: 88,
    },
    {
      firstName: "Jordan",
      lastName: "Lee",
      email: "jordan.lee@example.com",
      patternLabel: "Driver",
      patternKey: "driver",
      trait: trait(8, 5, 7, 4, 5, 5, 35),
      job: trait(7, 6, 8, 5, 4, 4, 33),
      positionIdx: 1,
      match: 91,
    },
    {
      firstName: "Sam",
      lastName: "Patel",
      email: "sam.patel@example.com",
      patternLabel: "Analyst",
      patternKey: "analyst",
      trait: trait(6, 4, 5, 7, 8, 4, 28),
      job: trait(5, 5, 5, 8, 7, 4, 27),
      positionIdx: 0,
      match: 72,
    },
    {
      firstName: "Casey",
      lastName: "Nguyen",
      email: "casey.nguyen@example.com",
      patternLabel: "Connector",
      patternKey: "connector",
      trait: trait(4, 9, 5, 5, 5, 6, 31),
      job: trait(5, 8, 6, 5, 5, 5, 30),
      positionIdx: 1,
      match: 65,
    },
  ];

  for (const d of demos) {
    const [exists] = await pool.query(
      `SELECT id FROM culture_survey_sessions WHERE company_id = ? AND email = ? LIMIT 1`,
      [companyId, d.email],
    );
    if (exists[0]) {
      console.log("skip survey (exists)", d.email);
      continue;
    }
    const pid = positionIds[d.positionIdx];
    const matches = JSON.stringify([
      { positionId: pid, matchPercent: d.match },
    ]);
    const id = nanoid();
    await pool.query(
      `INSERT INTO culture_survey_sessions
       (id, company_id, status, language, first_name, last_name, email, position_ids_json,
        trait_scores_json, job_scores_json, pattern_key, pattern_label, avoidant, matches_json)
       VALUES (?, ?, 'complete', 'en', ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        id,
        companyId,
        d.firstName,
        d.lastName,
        d.email,
        JSON.stringify([pid]),
        d.trait,
        d.job,
        d.patternKey,
        d.patternLabel,
        matches,
      ],
    );
    console.log("survey", d.email);
  }

  const [invExists] = await pool.query(
    `SELECT id FROM culture_invitations WHERE company_id = ? AND email = ? LIMIT 1`,
    [companyId, "demo-invite@goxxii.com"],
  );
  if (!invExists[0]) {
    const token = randomBytes(16).toString("hex");
    const expires = new Date(Date.now() + 14 * 864e5);
    await pool.query(
      `INSERT INTO culture_invitations
       (id, company_id, token, category, language, email, position_id, status, message, expires_at)
       VALUES (?, ?, ?, 'applicant', 'en', ?, ?, 'pending', ?, ?)`,
      [
        nanoid(),
        companyId,
        token,
        "demo-invite@goxxii.com",
        positionIds[0],
        "Demo invitation for client testing",
        expires,
      ],
    );
    console.log("invitation demo-invite@goxxii.com token in DB");
  }

  await pool.end();
  console.log("Culture demo seed complete. Open /culture for charts.");
}

main().catch((e) => {
  explainConnectionError(e);
  console.error(e);
  process.exit(1);
});