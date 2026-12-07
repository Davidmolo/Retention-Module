/**
 * Import Culture Index CSV exports (metadata only — no proprietary survey words).
 *
 *   pnpm db:migrate
 *   pnpm culture:import -- "C:\\Users\\123\\Desktop\\culture data"
 *   pnpm culture:import -- path/to/positions.csv   (legacy simple format)
 */
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import { nanoid } from "nanoid";
import { createMysqlPool, explainConnectionError } from "./mysql-from-env.mjs";

nextEnv.loadEnvConfig(process.cwd());

const cliArgs = process.argv.slice(2).filter((a) => a !== "--");
const argPath = cliArgs[0];
const inputPath = path.resolve(
  argPath ||
    process.env.CULTURE_IMPORT_DIR ||
    process.env.CULTURE_IMPORT_CSV ||
    path.join(process.cwd(), "data", "culture", "import"),
);

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function patternKey(label) {
  const t = String(label || "").trim();
  if (!t) return "balanced";
  return slugify(t).slice(0, 48) || "balanced";
}

/** @returns {string[][]} */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let i = 0;
  const s = text.replace(/^\uFEFF/, "");
  let inQuotes = false;

  while (i < s.length) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += c;
      i += 1;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i += 1;
      continue;
    }
    if (c === ",") {
      row.push(field);
      field = "";
      i += 1;
      continue;
    }
    if (c === "\r" && s[i + 1] === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
      i += 2;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
      field = "";
      i += 1;
      continue;
    }
    field += c;
    i += 1;
  }
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

function rowsToObjects(rows) {
  if (rows.length < 2) return { header: [], records: [] };
  const header = rows[0].map((h) => h.trim());
  const records = rows.slice(1).map((cells) => {
    const o = {};
    header.forEach((name, idx) => {
      o[name] = cells[idx]?.trim() ?? "";
    });
    return o;
  });
  return { header, records };
}

function readCsvFile(filePath) {
  return rowsToObjects(parseCsv(fs.readFileSync(filePath, "utf8")));
}

function findExportFile(dir, prefix) {
  const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().startsWith(prefix) && f.endsWith(".csv"));
  files.sort();
  return files.length ? path.join(dir, files[files.length - 1]) : null;
}

function parseUsDate(s) {
  const t = String(s || "").trim();
  if (!t) return null;
  const m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  const d = new Date(`${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseDateTime(s) {
  const t = String(s || "").trim();
  if (!t || t.startsWith("01/01/0001")) return null;
  const d = new Date(t.replace(" ", "T"));
  if (!Number.isNaN(d.getTime())) return d;
  return parseUsDate(t);
}

function mapPositionStatus(reason) {
  const r = String(reason || "").toLowerCase();
  if (r === "open" || r === "new") return "open";
  if (r) return "closed";
  return "open";
}

function mapInvitationStatus(status) {
  const s = String(status || "").toLowerCase();
  if (s === "expired") return "expired";
  if (s === "completed") return "complete";
  if (s === "opened" || s === "clicked") return "opened";
  return "pending";
}

async function legacyPositionsCsv(pool, companyId, csvPath) {
  const { header, records } = readCsvFile(csvPath);
  const idx = (name) => header.indexOf(name);
  let imported = 0;
  for (const row of records) {
    const cells = header.map((h) => row[h] ?? "");
    const pick = (col) => cells[idx(col)] ?? "";
    const title = pick("title");
    if (!title) continue;
    const idealProfile = {
      patternKey: pick("patternKey") || "balanced",
      euMin: Number(pick("euMin") || 20),
      euMax: Number(pick("euMax") || 45),
      axisScores: {
        A: Number(pick("A") || 5),
        B: Number(pick("B") || 5),
        C: Number(pick("C") || 5),
        D: Number(pick("D") || 5),
        L: Number(pick("L") || 5),
        I: Number(pick("I") || 5),
      },
    };
    await upsertPosition(pool, companyId, {
      externalId: null,
      title,
      description: pick("description"),
      status: pick("status") || "open",
      idealProfile,
    });
    imported++;
  }
  return imported;
}

async function upsertPosition(pool, companyId, { externalId, title, description, status, idealProfile }) {
  const slug = slugify(title);
  let id;
  if (externalId) {
    const [byExt] = await pool.query(
      `SELECT id FROM culture_positions WHERE company_id = ? AND external_id = ? LIMIT 1`,
      [companyId, externalId],
    );
    id = byExt[0]?.id;
  }
  if (!id) {
    const [existing] = await pool.query(
      `SELECT id FROM culture_positions WHERE company_id = ? AND (title = ? OR slug = ?) LIMIT 1`,
      [companyId, title, slug],
    );
    id = existing[0]?.id;
  }

  if (id) {
    await pool.query(
      `UPDATE culture_positions SET title = ?, description = ?, status = ?, ideal_profile_json = ?, external_id = COALESCE(?, external_id) WHERE id = ?`,
      [title, description ?? "", status, JSON.stringify(idealProfile), externalId, id],
    );
    return id;
  }

  id = nanoid();
  await pool.query(
    `INSERT INTO culture_positions
     (id, company_id, slug, title, description, status, ideal_profile_json, external_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, companyId, slug, title, description ?? "", status, JSON.stringify(idealProfile), externalId],
  );
  return id;
}

async function loadPositionTitleMap(pool, companyId) {
  const [rows] = await pool.query(
    `SELECT id, title FROM culture_positions WHERE company_id = ?`,
    [companyId],
  );
  const map = new Map();
  for (const r of rows) map.set(String(r.title).trim(), r.id);
  return map;
}

async function importCiExport(pool, companyId, dir) {
  const stats = { positions: 0, surveys: 0, invitations: 0, orgCharts: 0, users: 0 };

  const positionsFile = findExportFile(dir, "positions_");
  if (positionsFile) {
    const { records } = readCsvFile(positionsFile);
    for (const r of records) {
      const title = r["Position Name"];
      if (!title) continue;
      const trait = r["Trait Pattern"] || "";
      const idealProfile = {
        patternKey: patternKey(trait),
        patternLabel: trait || undefined,
        ciIdealCode: r["Ideal"] || undefined,
        euMin: 20,
        euMax: 45,
        axisScores: { A: 5, B: 5, C: 5, D: 5, L: 5, I: 5 },
      };
      const notes = [r["Notes"], r["Job Code"]].filter(Boolean).join(" · ");
      await upsertPosition(pool, companyId, {
        externalId: r["Position ID"] || null,
        title,
        description: notes,
        status: mapPositionStatus(r["Status Reason"]),
        idealProfile,
      });
      stats.positions++;
    }
    console.log(`positions: ${stats.positions} from ${path.basename(positionsFile)}`);
  }

  const positionByTitle = await loadPositionTitleMap(pool, companyId);

  const surveysFile = findExportFile(dir, "surveys_");
  if (surveysFile) {
    const { records } = readCsvFile(surveysFile);
    const [existingRows] = await pool.query(
      `SELECT id, external_id FROM culture_survey_sessions WHERE company_id = ? AND external_id IS NOT NULL`,
      [companyId],
    );
    const sessionByExternal = new Map(
      existingRows.map((row) => [String(row.external_id), row.id]),
    );

    for (const r of records) {
      const externalId = r["Survey Id"];
      if (!externalId) continue;
      const posTitle = (r["Positions Applied To"] || r["Job Title"] || "").trim();
      const positionId = posTitle ? positionByTitle.get(posTitle) ?? null : null;
      const positionIds = positionId ? [positionId] : [];
      const surveyDate = parseUsDate(r["Survey Date"]);
      const trait = r["Trait Pattern"] || "";
      const firstName = r["First Name"] || null;
      const lastName = r["Last Name"] || null;
      const email = r["Email"] || null;
      const phone = r["Phone Number"] || null;
      const employeeStatus = r["Employee Status"] || null;
      const notes = r["Notes"] || null;
      const jobTitle = (r["Job Title"] || "").trim() || null;
      const assignedToCi = (r["Assigned To"] || "").trim() || null;
      const ciReportUrl = (r["Survey Report URL"] || "").trim() || null;
      const documentsReceived = /^yes$/i.test(String(r["Survey Documents Received"] || ""));
      const pKey = patternKey(trait);
      const pLabel = trait || null;
      const positionJson = JSON.stringify(positionIds);
      const existingId = sessionByExternal.get(String(externalId));

      if (existingId) {
        await pool.query(
          `UPDATE culture_survey_sessions SET
             status = 'complete',
             first_name = ?, last_name = ?, email = ?, phone = ?, employee_status = ?, notes = ?,
             job_title = ?, assigned_to_ci = ?, ci_report_url = ?, documents_received = ?,
             pattern_key = ?, pattern_label = ?, position_ids_json = ?, import_source = 'culture_index',
             updated_at = COALESCE(?, updated_at)
           WHERE id = ?`,
          [
            firstName,
            lastName,
            email,
            phone,
            employeeStatus,
            notes,
            jobTitle,
            assignedToCi,
            ciReportUrl,
            documentsReceived ? 1 : 0,
            pKey,
            pLabel,
            positionJson,
            surveyDate,
            existingId,
          ],
        );
      } else {
        const id = nanoid();
        sessionByExternal.set(String(externalId), id);
        await pool.query(
          `INSERT INTO culture_survey_sessions
           (id, company_id, external_id, status, language, first_name, last_name, email, phone,
            employee_status, notes, job_title, assigned_to_ci, ci_report_url, documents_received,
            position_ids_json, pattern_key, pattern_label, import_source,
            trait_scores_json, created_at, updated_at)
           VALUES (?, ?, ?, 'complete', 'en', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'culture_index', NULL, ?, ?)`,
          [
            id,
            companyId,
            externalId,
            firstName,
            lastName,
            email,
            phone,
            employeeStatus,
            notes,
            jobTitle,
            assignedToCi,
            ciReportUrl,
            documentsReceived ? 1 : 0,
            positionJson,
            pKey,
            pLabel,
            surveyDate ?? new Date(),
            surveyDate ?? new Date(),
          ],
        );
      }
      stats.surveys++;
    }
    console.log(`surveys: ${stats.surveys} from ${path.basename(surveysFile)}`);
  }

  const invitationsFile = findExportFile(dir, "invitations_");
  if (invitationsFile) {
    const { records } = readCsvFile(invitationsFile);
    for (const r of records) {
      const externalId = r["Invitation Id"];
      const email = r["Recipients Email"];
      if (!externalId || !email) continue;
      const positionId = positionByTitle.get(String(r["Position Name"] || "").trim()) ?? null;
      const sent = parseUsDate(r["Sent Date"]) ?? new Date();
      const expires = new Date(sent);
      expires.setDate(expires.getDate() + 30);

      const [existing] = await pool.query(
        `SELECT id FROM culture_invitations WHERE company_id = ? AND external_id = ? LIMIT 1`,
        [companyId, externalId],
      );

      if (existing[0]) {
        await pool.query(
          `UPDATE culture_invitations SET email = ?, status = ?, position_id = ? WHERE id = ?`,
          [email, mapInvitationStatus(r["Status"]), positionId, existing[0].id],
        );
      } else {
        await pool.query(
          `INSERT INTO culture_invitations
           (id, company_id, token, category, language, email, position_id, status, message, expires_at, external_id)
           VALUES (?, ?, ?, 'applicant', 'en', ?, ?, ?, NULL, ?, ?)`,
          [
            nanoid(),
            companyId,
            randomToken(),
            email,
            positionId,
            mapInvitationStatus(r["Status"]),
            expires,
            externalId,
          ],
        );
      }
      stats.invitations++;
    }
    console.log(`invitations: ${stats.invitations} from ${path.basename(invitationsFile)}`);
  }

  const orgFile = findExportFile(dir, "org_charts_");
  if (orgFile) {
    const { records } = readCsvFile(orgFile);
    for (const r of records) {
      const externalId = r["Org Chart ID"];
      const name = r["Chart Name"];
      if (!externalId || !name) continue;
      const status = String(r["Status Name"] || "active").toLowerCase();
      const [existing] = await pool.query(
        `SELECT id FROM culture_org_charts WHERE company_id = ? AND external_id = ? LIMIT 1`,
        [companyId, externalId],
      );
      const fields = {
        name,
        status,
        assignedTo: r["AssignedTo"] || null,
        createdBy: r["Created By"] || null,
        created: parseDateTime(r["Created Date"]),
        modified: parseDateTime(r["Modified Date"]),
      };
      if (existing[0]) {
        await pool.query(
          `UPDATE culture_org_charts SET name = ?, status = ?, assigned_to = ?, created_by = ?,
           source_created_at = ?, source_modified_at = ? WHERE id = ?`,
          [
            fields.name,
            fields.status,
            fields.assignedTo,
            fields.createdBy,
            fields.created,
            fields.modified,
            existing[0].id,
          ],
        );
      } else {
        await pool.query(
          `INSERT INTO culture_org_charts
           (id, company_id, external_id, name, status, assigned_to, created_by, source_created_at, source_modified_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            nanoid(),
            companyId,
            externalId,
            fields.name,
            fields.status,
            fields.assignedTo,
            fields.createdBy,
            fields.created,
            fields.modified,
          ],
        );
      }
      stats.orgCharts++;
    }
    console.log(`org charts: ${stats.orgCharts} from ${path.basename(orgFile)}`);
  }

  const usersFile = findExportFile(dir, "users_");
  if (usersFile) {
    const { records } = readCsvFile(usersFile);
    for (const r of records) {
      const externalId = r["User ID"];
      const email = r["Email"];
      const name = r["Name"];
      if (!externalId || !email || !name) continue;
      const [existing] = await pool.query(
        `SELECT id FROM culture_portal_users WHERE company_id = ? AND external_id = ? LIMIT 1`,
        [companyId, externalId],
      );
      const row = {
        name,
        email,
        city: r["City"] || null,
        accessLevel: r["Access Level"] || null,
        isAdmin: /^true$/i.test(r["Is Admin"]),
        isCfilter: /^true$/i.test(r["Is CFilter"]),
        created: parseDateTime(r["Create Date"]),
        modified: parseDateTime(r["Modified Date"]),
        lastLogin: parseDateTime(r["Last Login"]),
      };
      if (existing[0]) {
        await pool.query(
          `UPDATE culture_portal_users SET name = ?, email = ?, city = ?, access_level = ?,
           is_admin = ?, is_cfilter = ?, source_created_at = ?, source_modified_at = ?, last_login_at = ?
           WHERE id = ?`,
          [
            row.name,
            row.email,
            row.city,
            row.accessLevel,
            row.isAdmin ? 1 : 0,
            row.isCfilter ? 1 : 0,
            row.created,
            row.modified,
            row.lastLogin,
            existing[0].id,
          ],
        );
      } else {
        await pool.query(
          `INSERT INTO culture_portal_users
           (id, company_id, external_id, name, email, city, access_level, is_admin, is_cfilter,
            source_created_at, source_modified_at, last_login_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            nanoid(),
            companyId,
            externalId,
            row.name,
            row.email,
            row.city,
            row.accessLevel,
            row.isAdmin ? 1 : 0,
            row.isCfilter ? 1 : 0,
            row.created,
            row.modified,
            row.lastLogin,
          ],
        );
      }
      stats.users++;
    }
    console.log(`portal users: ${stats.users} from ${path.basename(usersFile)}`);
  }

  await importOrgChartPositions(pool, companyId, dir);
  await importOrgChartMembersCsv(pool, companyId, dir);
  await rebuildOrgChartMembersFromPositions(pool, companyId);

  return stats;
}

async function chartIdByExternal(pool, companyId, externalId) {
  const [rows] = await pool.query(
    `SELECT id FROM culture_org_charts WHERE company_id = ? AND external_id = ? LIMIT 1`,
    [companyId, String(externalId)],
  );
  return rows[0]?.id ?? null;
}

async function importOrgChartPositions(pool, companyId, dir) {
  const file = findExportFile(dir, "org_chart_positions_");
  if (!file) return;
  const positionByTitle = await loadPositionTitleMap(pool, companyId);
  const { records } = readCsvFile(file);
  let n = 0;
  for (const r of records) {
    const chartExt = r["Org Chart ID"];
    const posTitle = (r["Position Name"] || "").trim();
    if (!chartExt || !posTitle) continue;
    const chartId = await chartIdByExternal(pool, companyId, chartExt);
    const positionId = positionByTitle.get(posTitle);
    if (!chartId || !positionId) continue;
    await pool.query(
      `INSERT IGNORE INTO culture_org_chart_positions (org_chart_id, position_id) VALUES (?, ?)`,
      [chartId, positionId],
    );
    n++;
  }
  console.log(`org chart positions: ${n} links from ${path.basename(file)}`);
}

async function importOrgChartMembersCsv(pool, companyId, dir) {
  const file = findExportFile(dir, "org_chart_members_");
  if (!file) return;
  const { records } = readCsvFile(file);
  let n = 0;
  for (const r of records) {
    const chartExt = r["Org Chart ID"];
    const surveyExt = r["Survey Id"];
    if (!chartExt || !surveyExt) continue;
    const chartId = await chartIdByExternal(pool, companyId, chartExt);
    if (!chartId) continue;
    const [sessions] = await pool.query(
      `SELECT id FROM culture_survey_sessions WHERE company_id = ? AND external_id = ? LIMIT 1`,
      [companyId, String(surveyExt)],
    );
    const sessionId = sessions[0]?.id;
    if (!sessionId) continue;
    await pool.query(
      `INSERT IGNORE INTO culture_org_chart_members (org_chart_id, survey_session_id) VALUES (?, ?)`,
      [chartId, sessionId],
    );
    n++;
  }
  console.log(`org chart members (csv): ${n} from ${path.basename(file)}`);
}

async function rebuildOrgChartMembersFromPositions(pool, companyId) {
  const [res] = await pool.query(
    `INSERT IGNORE INTO culture_org_chart_members (org_chart_id, survey_session_id)
     SELECT ocp.org_chart_id, s.id
     FROM culture_org_chart_positions ocp
     INNER JOIN culture_org_charts c ON c.id = ocp.org_chart_id
     INNER JOIN culture_survey_sessions s ON s.company_id = c.company_id
       AND s.status = 'complete'
       AND JSON_CONTAINS(s.position_ids_json, JSON_QUOTE(ocp.position_id), '$')
     WHERE c.company_id = ?`,
    [companyId],
  );
  const n = res.affectedRows ?? 0;
  if (n > 0) console.log(`org chart members (from positions): ${n} linked`);
}

function randomToken() {
  return nanoid(32);
}

async function main() {
  if (!fs.existsSync(inputPath)) {
    console.error(`Path not found: ${inputPath}`);
    process.exit(1);
  }

  const pool = createMysqlPool();
  const companySlug = process.env.CULTURE_COMPANY_SLUG?.trim() || "xxii-century";
  const [companies] = await pool.query(
    "SELECT id FROM culture_companies WHERE slug = ? LIMIT 1",
    [companySlug],
  );
  const companyId = companies[0]?.id;
  if (!companyId) {
    console.error(`Culture company not found (${companySlug}). Run pnpm db:migrate.`);
    process.exit(1);
  }

  const stat = fs.statSync(inputPath);
  if (stat.isDirectory()) {
    const stats = await importCiExport(pool, companyId, inputPath);
    const total = Object.values(stats).reduce((a, b) => a + b, 0);
    if (total === 0) {
      console.error("No CI export CSVs found (positions_, surveys_, invitations_, org_charts_, users_).");
      process.exit(1);
    }
    console.log("Import finished.", stats);
  } else {
    const n = await legacyPositionsCsv(pool, companyId, inputPath);
    console.log(`Imported ${n} position(s) from legacy CSV.`);
  }

  await pool.end();
}

main().catch((e) => {
  explainConnectionError(e);
  console.error(e);
  process.exit(1);
});