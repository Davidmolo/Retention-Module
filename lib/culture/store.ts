import { randomBytes } from "crypto";
import { nanoid } from "nanoid";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";
import { sendAppEmail } from "@/lib/mail";
import {
  matchPercentForIdeal,
  scoreSurveySections,
} from "./scoring";
import { ciInventoryEnabled, getCiSectionColumns } from "./ciInventory";
import { getWordBankForSection, mapWordsForClient } from "./wordBank";
import {
  DEFAULT_IDEAL_PROFILE,
  type CultureInvitation,
  type CultureInvitationDetail,
  type CultureInvitationRow,
  type CulturePosition,
  type CultureOverview,
  type CultureSurveySession,
  type CultureOrgChart,
  type CultureOrgChartDetail,
  type CultureOverviewOrgChart,
  type CulturePortalUser,
  type IdealProfile,
  type InvitationCategory,
  type SessionMatch,
  type TraitScores,
} from "./types";
import { normalizeTraitScores } from "./normalizeScores";
import { idealPatternLabel } from "./idealDisplay";
import {
  assertRequiredIntake,
  normalizeIntake,
  type CultureSessionIntake,
} from "./intake";
import {
  cultureApplicantApplyUrl,
  cultureGeneralSurveyUrl,
  cultureInviteSurveyUrl,
} from "./publicLinks";
import { loadSurveyReportMeta } from "./surveyReportMeta";
import { generateAndPersistNarrative } from "./wordSummary/narrativeStore";
import { cultureLogoPath, mapCultureBrand, publicConsentCopy } from "./brand";
import { writeBrandLogoFile } from "./brandLogoStorage";
import { mkdir, writeFile } from "fs/promises";
import { dirname, join } from "path";
import type { CultureBrandPublic, CultureCompanyOption } from "./types";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

function toIso(v: Date | string | null | undefined): string | null {
  if (v == null) return null;
  if (v instanceof Date) return v.toISOString();
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toISOString();
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw === "object") return raw as T;
  if (typeof raw === "string") {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

interface CompanyRow extends RowDataPacket {
  id: string;
  slug: string;
  name: string;
  legal_name?: string | null;
  logo_path?: string | null;
}

function brandFromCompany(row: CompanyRow): CultureBrandPublic {
  return mapCultureBrand(row);
}

interface PositionRow extends RowDataPacket {
  id: string;
  company_id: string;
  slug: string;
  title: string;
  description: string | null;
  status: string;
  ideal_profile_json: unknown;
  external_id?: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapPosition(row: PositionRow): CulturePosition {
  return {
    id: row.id,
    companyId: row.company_id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? "",
    status: row.status as CulturePosition["status"],
    idealProfile: parseJson<IdealProfile>(row.ideal_profile_json, {
      ...DEFAULT_IDEAL_PROFILE,
    }),
    externalId: row.external_id ?? null,
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at) ?? "",
  };
}

export async function getCompanyBySlug(slug: string) {
  const pool = getPool();
  const [rows] = await pool.query<CompanyRow[]>(
    `SELECT id, slug, name, legal_name, logo_path FROM culture_companies WHERE slug = ? LIMIT 1`,
    [slug],
  );
  const row = rows[0];
  if (!row) return null;
  return row;
}

async function getCompanyById(id: string) {
  const pool = getPool();
  const [rows] = await pool.query<CompanyRow[]>(
    `SELECT id, slug, name, legal_name, logo_path FROM culture_companies WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listCultureCompanies(): Promise<CultureCompanyOption[]> {
  const pool = getPool();
  const [rows] = await pool.query<CompanyRow[]>(
    `SELECT id, slug, name, legal_name, logo_path FROM culture_companies ORDER BY name`,
  );
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    legalName: row.legal_name?.trim() || row.name,
    logoPath: cultureLogoPath(row.logo_path, row.slug),
    generalSurveyUrl: cultureGeneralSurveyUrl(row.slug),
  }));
}

export async function updateCultureCompanyBranding(
  slug: string,
  input: { name: string; legalName: string },
) {
  const name = input.name.trim();
  const legalName = input.legalName.trim();
  if (!name) throw Object.assign(new Error("Display name is required."), { status: 400 });
  if (!legalName) {
    throw Object.assign(new Error("Legal name is required."), { status: 400 });
  }
  const pool = getPool();
  const [result] = await pool.query(
    `UPDATE culture_companies SET name = ?, legal_name = ? WHERE slug = ? LIMIT 1`,
    [name, legalName, slug],
  );
  const affected = (result as { affectedRows?: number }).affectedRows ?? 0;
  if (!affected) throw Object.assign(new Error("Company not found"), { status: 404 });
  return getCompanyBySlug(slug);
}

export async function saveCultureCompanyLogo(slug: string, file: File) {
  const company = await getCompanyBySlug(slug);
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  await writeBrandLogoFile(slug, file);
  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
  const buf = Buffer.from(await file.arrayBuffer());
  const publicRel = `/hire/logos/${slug}.${ext}`;
  const publicAbs = join(process.cwd(), "public", "hire", "logos", `${slug}.${ext}`);
  await mkdir(dirname(publicAbs), { recursive: true });
  await writeFile(publicAbs, buf);
  await getPool().query(
    `UPDATE culture_companies SET logo_path = ? WHERE id = ? LIMIT 1`,
    [publicRel, company.id],
  );
  return publicRel;
}

async function defaultCompany(): Promise<CompanyRow> {
  const slug = process.env.CULTURE_COMPANY_SLUG?.trim() || "xxii";
  let company = await getCompanyBySlug(slug);
  if (!company && slug === "xxii") {
    company = await getCompanyBySlug("xxii-century");
  }
  if (!company) {
    throw new Error(
      `Culture company not found (slug ${slug}). Run db:migrate.`,
    );
  }
  return company;
}

export async function listPositions(): Promise<CulturePosition[]> {
  const company = await defaultCompany();
  return listPositionsForCompanyId(company.id);
}

export async function listPositionsForCompanySlug(slug: string): Promise<CulturePosition[]> {
  const company = await getCompanyBySlug(slug);
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  return listPositionsForCompanyId(company.id);
}

async function listPositionsForCompanyId(companyId: string): Promise<CulturePosition[]> {
  const pool = getPool();
  const [rows] = await pool.query<PositionRow[]>(
    `SELECT * FROM culture_positions WHERE company_id = ? ORDER BY updated_at DESC`,
    [companyId],
  );
  return rows.map(mapPosition);
}

export async function getPosition(id: string): Promise<CulturePosition | null> {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<PositionRow[]>(
    `SELECT * FROM culture_positions WHERE id = ? AND company_id = ? LIMIT 1`,
    [id, company.id],
  );
  const row = rows[0];
  return row ? mapPosition(row) : null;
}

async function getPositionById(id: string): Promise<CulturePosition | null> {
  const pool = getPool();
  const [rows] = await pool.query<PositionRow[]>(
    `SELECT * FROM culture_positions WHERE id = ? LIMIT 1`,
    [id],
  );
  const row = rows[0];
  return row ? mapPosition(row) : null;
}

export async function createPosition(input: {
  title: string;
  description?: string;
  status?: string;
  idealProfile?: IdealProfile;
}): Promise<CulturePosition> {
  const company = await defaultCompany();
  let slug = slugify(input.title);
  const pool = getPool();
  const [existing] = await pool.query<RowDataPacket[]>(
    `SELECT id FROM culture_positions WHERE company_id = ? AND slug = ? LIMIT 1`,
    [company.id, slug],
  );
  if (existing[0]) slug = `${slug}-${Date.now().toString(36)}`;

  const id = nanoid();
  const ideal = input.idealProfile ?? DEFAULT_IDEAL_PROFILE;
  await pool.query(
    `INSERT INTO culture_positions
     (id, company_id, slug, title, description, status, ideal_profile_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      company.id,
      slug,
      input.title,
      input.description ?? "",
      input.status ?? "open",
      JSON.stringify(ideal),
    ],
  );
  const created = await getPosition(id);
  if (!created) throw new Error("Failed to create position");
  return created;
}

export async function updatePosition(
  id: string,
  input: {
    title: string;
    description?: string;
    status?: string;
    idealProfile?: IdealProfile;
  },
): Promise<CulturePosition> {
  const company = await defaultCompany();
  const pool = getPool();
  const ideal = input.idealProfile ?? DEFAULT_IDEAL_PROFILE;
  const [res] = await pool.query<ResultSetHeader>(
    `UPDATE culture_positions
     SET title = ?, description = ?, status = ?, ideal_profile_json = ?
     WHERE id = ? AND company_id = ?`,
    [
      input.title,
      input.description ?? "",
      input.status ?? "open",
      JSON.stringify(ideal),
      id,
      company.id,
    ],
  );
  if (res.affectedRows === 0) throw Object.assign(new Error("Not found"), { status: 404 });
  const updated = await getPosition(id);
  if (!updated) throw new Error("Not found");
  return updated;
}

export async function deletePosition(id: string): Promise<boolean> {
  const company = await defaultCompany();
  const pool = getPool();
  const pos = await getPosition(id);
  if (!pos) return false;

  const [sessions] = await pool.query<RowDataPacket[]>(
    `SELECT id, position_ids_json, matches_json FROM culture_survey_sessions WHERE company_id = ?`,
    [company.id],
  );
  for (const row of sessions) {
    const positionIds = parseJson<string[]>(row.position_ids_json, []);
    if (!positionIds.includes(id)) continue;
    const nextIds = positionIds.filter((pid) => pid !== id);
    const matches = parseJson<SessionMatch[]>(row.matches_json, []).filter(
      (m) => m.positionId !== id,
    );
    await pool.query(
      `UPDATE culture_survey_sessions SET position_ids_json = ?, matches_json = ? WHERE id = ?`,
      [JSON.stringify(nextIds), JSON.stringify(matches), row.id],
    );
  }

  const [res] = await pool.query<ResultSetHeader>(
    `DELETE FROM culture_positions WHERE id = ? AND company_id = ?`,
    [id, company.id],
  );
  return res.affectedRows > 0;
}

export async function listPositionApplicants(positionId: string) {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, first_name, last_name, email, pattern_label, position_ids_json, matches_json,
            trait_scores_json, job_scores_json,
            updated_at, resume_file_key, documents_received, ci_report_url
     FROM culture_survey_sessions
     WHERE company_id = ? AND status = 'complete'
     ORDER BY updated_at DESC
     LIMIT 200`,
    [company.id],
  );

  const out: {
    surveyId: string;
    firstName: string | null;
    lastName: string | null;
    email: string | null;
    patternLabel: string | null;
    matchPercent: number;
    completedAt: string | null;
    hasResume: boolean;
    documentsReceived: boolean;
    ciReportUrl: string | null;
  }[] = [];

  for (const row of rows) {
    const sessionPositions = parseJson<string[]>(row.position_ids_json, []);
    if (!sessionPositions.includes(positionId)) continue;
    const matches = parseJson<SessionMatch[]>(row.matches_json, []);
    let match = matches.find((m) => m.positionId === positionId)?.matchPercent;
    if (match == null) {
      const trait = normalizeTraitScores(parseJson(row.trait_scores_json, null));
      const job = normalizeTraitScores(parseJson(row.job_scores_json, null));
      const pos = await getPosition(positionId);
      if (trait && job && pos) {
        match = matchPercentForIdeal(trait, job, pos.idealProfile);
      } else {
        match = 0;
      }
    }
    out.push({
      surveyId: String(row.id),
      firstName: row.first_name ?? null,
      lastName: row.last_name ?? null,
      email: row.email ?? null,
      patternLabel: row.pattern_label ?? null,
      matchPercent: match,
      completedAt: toIso(row.updated_at),
      hasResume: Boolean(row.resume_file_key?.trim()),
      documentsReceived: Boolean(row.documents_received),
      ciReportUrl: row.ci_report_url ?? null,
    });
  }
  out.sort((a, b) => b.matchPercent - a.matchPercent);
  return out;
}

export async function getSurveyResumeKey(
  surveyId: string,
): Promise<{ resumeFileKey: string } | null> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT resume_file_key FROM culture_survey_sessions
     WHERE id = ? AND resume_file_key IS NOT NULL
     LIMIT 1`,
    [surveyId],
  );
  const key = rows[0]?.resume_file_key;
  if (!key || typeof key !== "string") return null;
  return { resumeFileKey: key };
}

interface InvitationRow extends RowDataPacket {
  id: string;
  company_id: string;
  token: string;
  category: string;
  language: string;
  email: string | null;
  position_id: string | null;
  status: string;
  message: string | null;
  expires_at: Date | string;
  created_at: Date | string;
  external_id?: string | null;
}

function normalizeCategory(raw: string): InvitationCategory {
  return raw === "general" ? "general" : "applicant";
}

function mapInvitation(row: InvitationRow): CultureInvitation {
  return {
    id: row.id,
    token: row.token,
    category: normalizeCategory(row.category),
    language: row.language,
    email: row.email,
    positionId: row.position_id,
    status: row.status,
    message: row.message,
    expiresAt: toIso(row.expires_at) ?? "",
    createdAt: toIso(row.created_at) ?? "",
  };
}

export async function listInvitations(): Promise<CultureInvitationRow[]> {
  const pool = getPool();
  const [rows] = await pool.query<
    (InvitationRow & {
      position_title: string | null;
      company_name: string;
    })[]
  >(
    `SELECT i.id, i.company_id, i.token, i.category, i.language, i.email, i.position_id, i.status,
            i.message, i.expires_at, i.created_at, i.external_id, p.title AS position_title,
            c.name AS company_name
     FROM culture_invitations i
     INNER JOIN culture_companies c ON c.id = i.company_id
     LEFT JOIN culture_positions p ON p.id = i.position_id
     ORDER BY i.created_at DESC LIMIT 100`,
  );
  return rows.map((row) => ({
    ...mapInvitation(row),
    positionTitle: row.position_title ?? null,
    companyId: row.company_id,
    companyName: row.company_name,
  }));
}

export async function getInvitation(id: string): Promise<CultureInvitationDetail | null> {
  const pool = getPool();
  const [rows] = await pool.query<
    (InvitationRow & { position_title: string | null })[]
  >(
    `SELECT i.id, i.company_id, i.token, i.category, i.language, i.email, i.position_id, i.status,
            i.message, i.expires_at, i.created_at, i.external_id, p.title AS position_title
     FROM culture_invitations i
     LEFT JOIN culture_positions p ON p.id = i.position_id
     WHERE i.id = ?
     LIMIT 1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  const base = mapInvitation(row);
  const [sessionRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, status FROM culture_survey_sessions
     WHERE invitation_id = ?
     ORDER BY updated_at DESC LIMIT 1`,
    [id],
  );
  const session = sessionRows[0];
  return {
    ...base,
    positionTitle: row.position_title ?? null,
    externalId: row.external_id ?? null,
    surveyUrl: cultureInviteSurveyUrl(base.token),
    linkedSurveyId: session ? String(session.id) : null,
    linkedSurveyStatus: session ? String(session.status) : null,
  };
}

export async function createInvitation(input: {
  category?: string;
  email?: string;
  positionId?: string;
  message?: string;
  createdByUserId?: number;
  companySlug?: string;
}) {
  const company = input.companySlug?.trim()
    ? await getCompanyBySlug(input.companySlug.trim())
    : await defaultCompany();
  if (!company) {
    throw Object.assign(new Error("Company not found"), { status: 404 });
  }
  const category = normalizeCategory(input.category ?? "applicant");
  const positionId =
    category === "applicant" ? input.positionId?.trim() || null : null;
  if (category === "applicant" && positionId) {
    const pool = getPool();
    const [posRows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM culture_positions WHERE id = ? AND company_id = ? LIMIT 1`,
      [positionId, company.id],
    );
    if (!posRows[0]) {
      throw Object.assign(new Error("Position not found"), { status: 404 });
    }
  }

  const id = nanoid();
  const token = randomBytes(16).toString("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const pool = getPool();
  await pool.query(
    `INSERT INTO culture_invitations
     (id, company_id, token, category, language, email, position_id, status, message, expires_at, created_by_user_id)
     VALUES (?, ?, ?, ?, 'en', ?, ?, 'pending', ?, ?, ?)`,
    [
      id,
      company.id,
      token,
      category,
      input.email ?? null,
      positionId,
      input.message ?? null,
      expiresAt,
      input.createdByUserId ?? null,
    ],
  );
  const surveyUrl = cultureInviteSurveyUrl(token);

  if (input.email) {
    const kind =
      category === "general"
        ? "Work Style Assessment"
        : "applicant Work Style Assessment";
    const lines = [
      input.message,
      "",
      `Please complete the ${kind} (about 10 minutes):`,
      surveyUrl,
    ].filter(Boolean);
    await sendAppEmail({
      to: input.email,
      subject: `${company.name} — ${kind}`,
      text: lines.join("\n"),
    });
  }

  const inv = await getInvitationByToken(token);
  return { invitation: inv!, surveyUrl, companySlug: company.slug };
}

export async function getInvitationByToken(token: string) {
  const pool = getPool();
  const [rows] = await pool.query<InvitationRow[]>(
    `SELECT i.* FROM culture_invitations i WHERE token = ? LIMIT 1`,
    [token],
  );
  const row = rows[0];
  if (!row) return null;
  const expires = new Date(row.expires_at);
  if (expires < new Date() && row.status !== "complete") {
    await pool.query(
      `UPDATE culture_invitations SET status = 'expired' WHERE id = ?`,
      [row.id],
    );
    return null;
  }
  return mapInvitation(row);
}

export async function getInviteSurveyContext(token: string) {
  const inv = await getInvitationByToken(token);
  if (!inv) throw Object.assign(new Error("Invitation not found"), { status: 404 });
  const pool = getPool();
  const [invMeta] = await pool.query<RowDataPacket[]>(
    `SELECT company_id FROM culture_invitations WHERE token = ? LIMIT 1`,
    [token],
  );
  const companyId = String(invMeta[0]?.company_id ?? "");
  const company = companyId ? await getCompanyById(companyId) : await defaultCompany();
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  const positions = await listOpenPositions(company.id);
  const brand = brandFromCompany(company);
  return {
    category: inv.category,
    language: inv.language,
    email: inv.email,
    positionId: inv.positionId,
    companyName: company.name,
    brand,
    consentCopy: publicConsentCopy(brandFromCompany(company).legalName),
    positions: positions.map((p) => ({
      id: p.id,
      title: p.title,
      patternKey: p.idealProfile.patternKey,
    })),
    ...(ciInventoryEnabled()
      ? {
          wordLayout: "ci-columns" as const,
          wordColumnsTraits: getCiSectionColumns(1),
          wordColumnsJob: getCiSectionColumns(2),
        }
      : {
          wordBankTraits: mapWordsForClient(getWordBankForSection("traits")),
          wordBankJob: mapWordsForClient(getWordBankForSection("job")),
        }),
  };
}

async function listOpenPositions(companyId: string) {
  const pool = getPool();
  const [rows] = await pool.query<PositionRow[]>(
    `SELECT * FROM culture_positions
     WHERE company_id = ? AND status IN ('open', 'new')
     ORDER BY title`,
    [companyId],
  );
  return rows.map(mapPosition);
}

export async function startInviteSession(
  token: string,
  input: CultureSessionIntake,
) {
  const intake = normalizeIntake(input);
  assertRequiredIntake(intake);
  const inv = await getInvitationByToken(token);
  if (!inv) throw Object.assign(new Error("Invitation not found"), { status: 404 });
  const ids = new Set<string>(intake.positionIds ?? []);
  if (inv.positionId) ids.add(inv.positionId);

  const sessionId = nanoid();
  const pool = getPool();
  const [invRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, company_id FROM culture_invitations WHERE token = ? LIMIT 1`,
    [token],
  );
  const invId = invRows[0]?.id as string;
  const companyId = String(invRows[0]?.company_id ?? "");
  if (!companyId) {
    throw Object.assign(new Error("Invitation not found"), { status: 404 });
  }

  await pool.query(
    `INSERT INTO culture_survey_sessions
     (id, company_id, invitation_id, status, language, first_name, last_name, email,
      phone, birth_month, birth_day, job_title, position_ids_json)
     VALUES (?, ?, ?, 'started', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      companyId,
      invId,
      inv.language,
      intake.firstName,
      intake.lastName,
      intake.email,
      intake.phone,
      intake.birthMonth,
      intake.birthDay,
      intake.jobTitle,
      JSON.stringify([...ids]),
    ],
  );
  await pool.query(
    `UPDATE culture_invitations SET status = 'opened', email = ? WHERE token = ?`,
    [intake.email, token],
  );
  return { sessionId };
}

export async function submitInviteSession(
  token: string,
  sessionId: string,
  section1WordIds: string[],
  section2WordIds: string[],
) {
  const inv = await getInvitationByToken(token);
  if (!inv) throw Object.assign(new Error("Invitation not found"), { status: 404 });
  return completeSession(sessionId, section1WordIds, section2WordIds, {
    onComplete: async () => {
      await getPool().query(
        `UPDATE culture_invitations SET status = 'complete' WHERE token = ?`,
        [token],
      );
    },
  });
}

export async function getApplyContext(companySlug: string, positionSlug?: string) {
  const company = await getCompanyBySlug(companySlug);
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  const positions = await listOpenPositions(company.id);
  let selected = null;
  if (positionSlug) {
    const pool = getPool();
    const [rows] = await pool.query<PositionRow[]>(
      `SELECT * FROM culture_positions WHERE company_id = ? AND slug = ? LIMIT 1`,
      [company.id, positionSlug],
    );
    if (!rows[0]) throw Object.assign(new Error("Position not found"), { status: 404 });
    selected = mapPosition(rows[0]);
  }
  const brand = brandFromCompany(company);
  return {
    companyName: company.name,
    companySlug: company.slug,
    brand,
    consentCopy: publicConsentCopy(brand.legalName),
    positions: positions.map((p) => ({ id: p.id, title: p.title, slug: p.slug })),
    selectedPosition: selected
      ? { id: selected.id, title: selected.title, slug: selected.slug }
      : null,
    ...(ciInventoryEnabled()
      ? {
          wordLayout: "ci-columns" as const,
          wordColumnsTraits: getCiSectionColumns(1),
          wordColumnsJob: getCiSectionColumns(2),
        }
      : {
          wordBankTraits: mapWordsForClient(getWordBankForSection("traits")),
          wordBankJob: mapWordsForClient(getWordBankForSection("job")),
        }),
  };
}

export async function startApplySession(
  companySlug: string,
  input: CultureSessionIntake,
  positionSlug?: string,
) {
  const intake = normalizeIntake(input);
  assertRequiredIntake(intake);
  const company = await getCompanyBySlug(companySlug);
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  const ids = new Set<string>(intake.positionIds ?? []);
  if (positionSlug) {
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM culture_positions WHERE company_id = ? AND slug = ? LIMIT 1`,
      [company.id, positionSlug],
    );
    if (rows[0]) ids.add(String(rows[0].id));
  }
  const sessionId = nanoid();
  await getPool().query(
    `INSERT INTO culture_survey_sessions
     (id, company_id, status, language, first_name, last_name, email,
      phone, birth_month, birth_day, job_title, position_ids_json)
     VALUES (?, ?, 'started', 'en', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      company.id,
      intake.firstName,
      intake.lastName,
      intake.email,
      intake.phone,
      intake.birthMonth,
      intake.birthDay,
      intake.jobTitle,
      JSON.stringify([...ids]),
    ],
  );
  return { sessionId };
}

export async function submitApplySession(
  companySlug: string,
  sessionId: string,
  section1WordIds: string[],
  section2WordIds: string[],
) {
  const company = await getCompanyBySlug(companySlug);
  if (!company) throw Object.assign(new Error("Company not found"), { status: 404 });
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id FROM culture_survey_sessions WHERE id = ? AND company_id = ? LIMIT 1`,
    [sessionId, company.id],
  );
  if (!rows[0]) throw Object.assign(new Error("Session not found"), { status: 404 });
  return completeSession(sessionId, section1WordIds, section2WordIds);
}

async function completeSession(
  sessionId: string,
  section1WordIds: string[],
  section2WordIds: string[],
  opts?: { onComplete?: () => Promise<void> },
) {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, company_id, position_ids_json FROM culture_survey_sessions WHERE id = ? LIMIT 1`,
    [sessionId],
  );
  const session = rows[0];
  if (!session) throw Object.assign(new Error("Session not found"), { status: 404 });

  const scored = scoreSurveySections(section1WordIds, section2WordIds);
  const positionIds = parseJson<string[]>(session.position_ids_json, []);

  const matches: SessionMatch[] = [];
  for (const pid of positionIds) {
    const pos = await getPositionById(pid);
    if (!pos) continue;
    matches.push({
      positionId: pid,
      matchPercent: matchPercentForIdeal(
        scored.traitScores,
        scored.jobScores,
        pos.idealProfile,
      ),
    });
  }

  const narrativeInput = {
    profilePattern: scored.patternLabel,
    traitScores: scored.traitScores,
    jobScores: scored.jobScores,
    section1WordIds,
    section2WordIds,
  };

  await pool.query(
    `UPDATE culture_survey_sessions SET
       status = 'complete',
       section1_word_ids_json = ?,
       section2_word_ids_json = ?,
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
       narrative_status = ?,
       narrative_status_started_at = NOW(),
       narrative_source = ?,
       narrative_error = ?,
       narrative_attempts = ?,
       narrative_duration_ms = ?,
       narrative_model = ?
     WHERE id = ?`,
    [
      JSON.stringify(section1WordIds),
      JSON.stringify(section2WordIds),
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
      null,
      null,
      "pending",
      null,
      null,
      null,
      null,
      null,
      sessionId,
    ],
  );

  void generateAndPersistNarrative(sessionId, narrativeInput).catch((err) => {
    console.error("[culture] background narrative on submit", err);
  });

  if (opts?.onComplete) await opts.onComplete();

  return {
    patternKey: scored.patternKey,
    patternLabel: scored.patternLabel,
    jobPatternKey: scored.jobPatternKey ?? null,
    jobPatternLabel: scored.jobPatternLabel ?? null,
    traitScores: scored.traitScores,
    jobScores: scored.jobScores,
    traitArrow: scored.traitArrow ?? null,
    jobArrow: scored.jobArrow ?? null,
    avoidant: scored.avoidant,
    matches,
  };
}

interface SessionRow extends RowDataPacket {
  id: string;
  company_id: string;
  invitation_id: string | null;
  status: string;
  language?: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  job_title: string | null;
  phone?: string | null;
  birth_month?: number | null;
  birth_day?: number | null;
  employee_status?: string | null;
  notes?: string | null;
  external_id?: string | null;
  import_source?: string | null;
  resume_file_key: string | null;
  ci_report_url?: string | null;
  documents_received?: number;
  assigned_to_ci?: string | null;
  position_ids_json: unknown;
  trait_scores_json: unknown;
  job_scores_json: unknown;
  section1_word_ids_json?: unknown;
  section2_word_ids_json?: unknown;
  traits_summary_json?: unknown;
  job_behavior_summary_json?: unknown;
  narrative_source?: string | null;
  narrative_fallback_reason?: string | null;
  narrative_status?: string | null;
  narrative_attempts?: number | null;
  narrative_error?: string | null;
  narrative_duration_ms?: number | null;
  narrative_model?: string | null;
  narrative_rejected_json?: string | null;
  narrative_plan_json?: string | null;
  narrative_attempts_json?: string | null;
  pattern_key: string | null;
  pattern_label: string | null;
  job_pattern_key?: string | null;
  job_pattern_label?: string | null;
  trait_arrow?: number | null;
  job_arrow?: number | null;
  avoidant: number;
  matches_json: unknown;
  created_at: Date | string;
  updated_at: Date | string;
}

type SessionListRow = SessionRow & {
  company_slug?: string | null;
  company_name?: string | null;
};

function mapSession(
  row: SessionListRow,
  linkedPositions: CultureSurveySession["linkedPositions"] = [],
): CultureSurveySession {
  return {
    id: row.id,
    companyId: row.company_id,
    companySlug: row.company_slug ?? undefined,
    companyName: row.company_name ?? undefined,
    invitationId: row.invitation_id,
    status: row.status,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    jobTitle: row.job_title,
    positionIds: parseJson<string[]>(row.position_ids_json, []),
    patternKey: row.pattern_key,
    patternLabel: row.pattern_label,
    jobPatternKey: row.job_pattern_key ?? null,
    jobPatternLabel: row.job_pattern_label ?? null,
    traitArrow:
      row.trait_arrow != null ? Number(row.trait_arrow) : null,
    jobArrow: row.job_arrow != null ? Number(row.job_arrow) : null,
    birthMonth: row.birth_month != null ? Number(row.birth_month) : null,
    birthDay: row.birth_day != null ? Number(row.birth_day) : null,
    traitScores: normalizeTraitScores(parseJson(row.trait_scores_json, null)),
    jobScores: normalizeTraitScores(parseJson(row.job_scores_json, null)),
    section1WordIds: parseJson<string[]>(row.section1_word_ids_json, []),
    section2WordIds: parseJson<string[]>(row.section2_word_ids_json, []),
    traitsSummary: parseJson<string[] | null>(row.traits_summary_json, null),
    jobBehaviorSummary: parseJson<string[] | null>(row.job_behavior_summary_json, null),
    narrativeSource:
      row.narrative_source === "grok" ||
        row.narrative_source === "fallback" ||
        row.narrative_source === "partial"
        ? row.narrative_source
        : null,
    narrativeFallbackReason: row.narrative_fallback_reason ?? null,
    narrativeStatus:
      row.narrative_status === "pending" ||
      row.narrative_status === "generating" ||
      row.narrative_status === "ready" ||
      row.narrative_status === "failed"
        ? row.narrative_status
        : null,
    narrativeAttempts: row.narrative_attempts ?? null,
    narrativeError: row.narrative_error ?? null,
    narrativeDurationMs: row.narrative_duration_ms ?? null,
    narrativeModel: row.narrative_model ?? null,
    narrativeRejectedJson: row.narrative_rejected_json ?? null,
    narrativePlanJson: row.narrative_plan_json ?? null,
    narrativeAttemptsJson: row.narrative_attempts_json ?? null,
    avoidant: Boolean(row.avoidant),
    matches: parseJson<SessionMatch[]>(row.matches_json, []),
    resumeFileKey: row.resume_file_key ?? null,
    completedAt:
      row.status === "complete" ? toIso(row.updated_at) : null,
    createdAt: toIso(row.created_at) ?? "",
    updatedAt: toIso(row.updated_at),
    externalId: row.external_id ?? null,
    phone: row.phone ?? null,
    employeeStatus: row.employee_status ?? null,
    notes: row.notes ?? null,
    importSource: row.import_source ?? null,
    language: row.language ?? "en",
    linkedPositions,
    ciReportUrl: row.ci_report_url ?? null,
    documentsReceived: Boolean(row.documents_received),
    assignedToCi: row.assigned_to_ci ?? null,
    hasResume: Boolean(row.resume_file_key?.trim()),
  };
}

async function linkedPositionsForSession(
  row: SessionRow,
  traitScores: TraitScores | null,
  jobScores: TraitScores | null,
): Promise<CultureSurveySession["linkedPositions"]> {
  const matches = parseJson<SessionMatch[]>(row.matches_json, []);
  const matchMap = new Map(matches.map((m) => [m.positionId, m.matchPercent]));
  const posIds = [
    ...new Set([
      ...parseJson<string[]>(row.position_ids_json, []),
      ...matches.map((m) => m.positionId),
    ]),
  ];
  const linked: CultureSurveySession["linkedPositions"] = [];
  for (const pid of posIds) {
    const pos = await getPositionById(pid);
    if (!pos) continue;
    const pct =
      matchMap.get(pid) ??
      (traitScores && jobScores
        ? matchPercentForIdeal(traitScores, jobScores, pos.idealProfile)
        : null);
    linked.push({
      id: pos.id,
      title: pos.title,
      externalId: pos.externalId,
      matchPercent: pct,
      idealPatternLabel: idealPatternLabel(pos.idealProfile),
      idealProfile: pos.idealProfile,
    });
  }
  linked.sort((a, b) => (b.matchPercent ?? 0) - (a.matchPercent ?? 0));
  return linked;
}

export async function saveSessionResume(
  sessionId: string,
  fileKey: string,
  scope: { companyId?: string; invitationToken?: string },
) {
  const pool = getPool();
  if (scope.invitationToken) {
    const inv = await getInvitationByToken(scope.invitationToken);
    if (!inv) throw Object.assign(new Error("Invitation not found"), { status: 404 });
    const [res] = await pool.query<ResultSetHeader>(
      `UPDATE culture_survey_sessions s
       INNER JOIN culture_invitations i ON i.id = s.invitation_id
       SET s.resume_file_key = ?
       WHERE s.id = ? AND i.token = ?`,
      [fileKey, sessionId, scope.invitationToken],
    );
    if (res.affectedRows === 0) {
      throw Object.assign(new Error("Session not found"), { status: 404 });
    }
    return { resumeFileKey: fileKey };
  }
  if (!scope.companyId) throw Object.assign(new Error("Invalid scope"), { status: 400 });
  const [res] = await pool.query<ResultSetHeader>(
    `UPDATE culture_survey_sessions SET resume_file_key = ? WHERE id = ? AND company_id = ?`,
    [fileKey, sessionId, scope.companyId],
  );
  if (res.affectedRows === 0) {
    throw Object.assign(new Error("Session not found"), { status: 404 });
  }
  return { resumeFileKey: fileKey };
}

export async function listSurveys(input?: {
  companyId?: string | null;
}): Promise<CultureSurveySession[]> {
  const pool = getPool();
  const companyId = input?.companyId?.trim() || null;
  const [rows] = await pool.query<SessionListRow[]>(
    `SELECT s.*, c.slug AS company_slug, c.name AS company_name
     FROM culture_survey_sessions s
     INNER JOIN culture_companies c ON c.id = s.company_id
     WHERE s.status = 'complete'
       AND (? IS NULL OR s.company_id = ?)
     ORDER BY s.updated_at DESC LIMIT 200`,
    [companyId, companyId],
  );
  return rows.map((row) => mapSession(row));
}

export async function getSurvey(id: string): Promise<CultureSurveySession | null> {
  const pool = getPool();
  const [rows] = await pool.query<SessionListRow[]>(
    `SELECT s.*, c.slug AS company_slug, c.name AS company_name
     FROM culture_survey_sessions s
     INNER JOIN culture_companies c ON c.id = s.company_id
     WHERE s.id = ? LIMIT 1`,
    [id],
  );
  const row = rows[0];
  if (!row) return null;
  const traitScores = normalizeTraitScores(parseJson(row.trait_scores_json, null));
  const jobScores = normalizeTraitScores(parseJson(row.job_scores_json, null));
  const linked = await linkedPositionsForSession(row, traitScores, jobScores);
  const meta = await loadSurveyReportMeta(pool, row);
  const { readValidatorTestSummary } = await import("./wordSummary/validatorTestSummary");
  return {
    ...mapSession(row, linked),
    companyName: meta.companyName ?? row.company_name ?? undefined,
    surveyType: meta.surveyType,
    administeredBy: meta.administeredBy,
    locationLabel: meta.locationLabel,
    referrer: meta.referrer,
    validatorTests: readValidatorTestSummary(),
  };
}

async function applicantCountsForPositions(
  pool: ReturnType<typeof getPool>,
  companyId: string,
  positionIds: string[],
): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  if (positionIds.length === 0) return counts;

  await Promise.all(
    positionIds.map(async (pid) => {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) AS c FROM culture_survey_sessions
         WHERE company_id = ? AND status = 'complete'
         AND JSON_CONTAINS(position_ids_json, JSON_QUOTE(?), '$')`,
        [companyId, pid],
      );
      counts.set(pid, Number(rows[0]?.c ?? 0));
    }),
  );
  return counts;
}

export async function getCultureOverview(): Promise<CultureOverview> {
  const company = await defaultCompany();
  const pool = getPool();
  const cid = company.id;

  const [[patternRows], [kpiRows], [positionRows], [recentRows], [orgChartRows], [portalUserRows]] =
    await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT pattern_label AS label, COUNT(*) AS count
         FROM culture_survey_sessions
         WHERE company_id = ? AND status = 'complete' AND pattern_label IS NOT NULL
         GROUP BY pattern_label
         ORDER BY count DESC`,
        [cid],
      ),
      pool.query<RowDataPacket[]>(
        `SELECT
           (SELECT COUNT(*) FROM culture_positions WHERE company_id = ? AND status IN ('open','new')) AS open_positions,
           (SELECT COUNT(*) FROM culture_invitations WHERE company_id = ? AND status IN ('pending','opened')) AS pending_invitations,
           (SELECT COUNT(*) FROM culture_survey_sessions WHERE company_id = ? AND status = 'complete') AS completed_surveys`,
        [cid, cid, cid],
      ),
      pool.query<PositionRow[]>(
        `SELECT * FROM culture_positions
         WHERE company_id = ? AND status IN ('open','new')
         ORDER BY updated_at DESC LIMIT 8`,
        [cid],
      ),
      pool.query<SessionRow[]>(
        `SELECT id, first_name, last_name, email, pattern_label, trait_scores_json, updated_at, status
         FROM culture_survey_sessions
         WHERE company_id = ? AND status = 'complete'
         ORDER BY updated_at DESC LIMIT 6`,
        [cid],
      ),
      pool.query<OrgChartRow[]>(
        `SELECT id, external_id, name, status, assigned_to, created_by, source_created_at, source_modified_at
         FROM culture_org_charts WHERE company_id = ? ORDER BY name ASC LIMIT 3`,
        [cid],
      ),
      pool.query<PortalUserRow[]>(
        `SELECT id, external_id, name, email, city, access_level, is_admin, is_cfilter, last_login_at, source_created_at
         FROM culture_portal_users WHERE company_id = ? ORDER BY name ASC LIMIT 4`,
        [cid],
      ),
    ]);

  const kpi = kpiRows[0] ?? {};
  const applicantCounts = await applicantCountsForPositions(
    pool,
    cid,
    positionRows.map((r) => r.id),
  );

  const openWithCounts = positionRows.map((row) => {
    const p = mapPosition(row);
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      status: p.status,
      applicantCount: applicantCounts.get(p.id) ?? 0,
      idealProfile: p.idealProfile,
      idealPatternLabel: idealPatternLabel(p.idealProfile),
    };
  });

  const surveys = recentRows.map((row) => ({
    id: row.id,
    name: [row.first_name, row.last_name].filter(Boolean).join(" ") || "—",
    email: row.email,
    patternLabel: row.pattern_label,
    completedAt: toIso(row.updated_at),
    traitScores: normalizeTraitScores(parseJson(row.trait_scores_json, null)),
  }));

  return {
    companyName: company.name,
    companySlug: company.slug,
    kpis: {
      openPositions: Number(kpi.open_positions ?? 0),
      pendingInvitations: Number(kpi.pending_invitations ?? 0),
      completedSurveys: Number(kpi.completed_surveys ?? 0),
    },
    patternDistribution: patternRows.map((r) => ({
      label: String(r.label),
      count: Number(r.count),
    })),
    applicantsByPosition: openWithCounts.map((p) => ({
      title: p.title,
      applicants: p.applicantCount,
    })),
    publicLinks: {
      applicantApply: cultureApplicantApplyUrl(company.slug),
      generalSurvey: cultureGeneralSurveyUrl(company.slug),
    },
    companySurveyLinks: (await listCultureCompanies()).map((c) => ({
      slug: c.slug,
      name: c.name,
      generalSurveyUrl: c.generalSurveyUrl,
      applicantApplyUrl: cultureApplicantApplyUrl(c.slug),
    })),
    generalSurveyLinks: (await listCultureCompanies()).map((c) => ({
      slug: c.slug,
      name: c.name,
      url: c.generalSurveyUrl,
    })),
    openPositions: openWithCounts,
    recentSurveys: surveys,
    orgCharts: await Promise.all(
      orgChartRows.map(async (r): Promise<CultureOverviewOrgChart> => {
        const base = mapOrgChartRow(r);
        const memberCount = await orgChartMemberCount(pool, r.id);
        const memberMix = await patternDistributionForOrgChart(r.id);
        let patternDistribution: { label: string; count: number }[] = [];
        let patternMixSource: CultureOverviewOrgChart["patternMixSource"] = "empty";
        if (memberMix && memberMix.length > 0) {
          patternDistribution = memberMix;
          patternMixSource = "members";
        } else if (patternRows.length > 0) {
          patternDistribution = patternRows.map((pr) => ({
            label: String(pr.label),
            count: Number(pr.count),
          }));
          patternMixSource = "company";
        }
        return { ...base, memberCount, patternDistribution, patternMixSource };
      }),
    ),
    portalUsers: portalUserRows.map((r) => ({
      id: r.id,
      externalId: r.external_id ?? null,
      name: r.name,
      email: r.email,
      city: r.city,
      accessLevel: r.access_level,
      isAdmin: Boolean(r.is_admin),
      isCfilter: Boolean(r.is_cfilter),
      lastLoginAt: toIso(r.last_login_at),
      sourceCreatedAt: toIso(r.source_created_at),
    })),
    topPatterns: patternRows.slice(0, 6).map((r) => ({
      label: String(r.label),
      count: Number(r.count),
    })),
  };
}

export function surveyReportText(session: CultureSurveySession): string {
  const name = [session.firstName, session.lastName].filter(Boolean).join(" ");
  const lines = [
    "Work Style Assessment Report",
    "==========================",
    `Name: ${name || "—"}`,
    `Email: ${session.email ?? "—"}`,
    `Pattern: ${session.patternLabel ?? "—"}`,
    "",
    "Position matches:",
  ];
  for (const m of session.matches) {
    lines.push(`  ${m.positionId}: ${m.matchPercent}%`);
  }
  return lines.join("\n");
}

export async function listSurveyPatternDistribution(): Promise<
  { label: string; count: number }[]
> {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT pattern_label AS label, COUNT(*) AS count
     FROM culture_survey_sessions
     WHERE company_id = ? AND status = 'complete' AND pattern_label IS NOT NULL
     GROUP BY pattern_label
     ORDER BY count DESC`,
    [company.id],
  );
  return rows.map((r) => ({ label: String(r.label), count: Number(r.count) }));
}

interface OrgChartRow extends RowDataPacket {
  id: string;
  external_id: string | null;
  name: string;
  status: string;
  assigned_to: string | null;
  created_by: string | null;
  source_created_at: Date | string | null;
  source_modified_at: Date | string | null;
}

interface PortalUserRow extends RowDataPacket {
  id: string;
  external_id: string | null;
  name: string;
  email: string;
  city: string | null;
  access_level: string | null;
  is_admin: number;
  is_cfilter: number;
  last_login_at: Date | string | null;
  source_created_at: Date | string | null;
}

export async function listOrgCharts(): Promise<CultureOrgChart[]> {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<OrgChartRow[]>(
    `SELECT id, external_id, name, status, assigned_to, created_by, source_created_at, source_modified_at
     FROM culture_org_charts WHERE company_id = ? ORDER BY name ASC`,
    [company.id],
  );
  return rows.map(mapOrgChartRow);
}

function mapOrgChartRow(r: OrgChartRow): CultureOrgChart {
  return {
    id: r.id,
    externalId: r.external_id,
    name: r.name,
    status: r.status,
    assignedTo: r.assigned_to,
    createdBy: r.created_by,
    sourceCreatedAt: toIso(r.source_created_at),
    sourceModifiedAt: toIso(r.source_modified_at),
  };
}

export async function orgChartMemberCount(
  pool: ReturnType<typeof getPool>,
  orgChartId: string,
): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM culture_org_chart_members WHERE org_chart_id = ?`,
    [orgChartId],
  );
  return Number(rows[0]?.c ?? 0);
}

export async function patternDistributionForOrgChart(
  orgChartId: string,
): Promise<{ label: string; count: number }[] | null> {
  const company = await defaultCompany();
  const pool = getPool();
  const memberCount = await orgChartMemberCount(pool, orgChartId);
  if (memberCount === 0) return null;

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT s.pattern_label AS label, COUNT(*) AS count
     FROM culture_org_chart_members m
     INNER JOIN culture_survey_sessions s ON s.id = m.survey_session_id
     WHERE m.org_chart_id = ? AND s.company_id = ? AND s.status = 'complete'
       AND s.pattern_label IS NOT NULL
     GROUP BY s.pattern_label
     ORDER BY count DESC`,
    [orgChartId, company.id],
  );
  if (rows.length === 0) return null;
  return rows.map((r) => ({ label: String(r.label), count: Number(r.count) }));
}

export async function getOrgChartDetail(id: string): Promise<CultureOrgChartDetail | null> {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<OrgChartRow[]>(
    `SELECT id, external_id, name, status, assigned_to, created_by, source_created_at, source_modified_at
     FROM culture_org_charts WHERE id = ? AND company_id = ? LIMIT 1`,
    [id, company.id],
  );
  const row = rows[0];
  if (!row) return null;

  const base = mapOrgChartRow(row);
  const memberCount = await orgChartMemberCount(pool, id);
  const memberMix = await patternDistributionForOrgChart(id);
  const companyMix = await listSurveyPatternDistribution();

  let patternDistribution: { label: string; count: number }[] = [];
  let patternMixSource: CultureOrgChartDetail["patternMixSource"] = "empty";

  if (memberMix && memberMix.length > 0) {
    patternDistribution = memberMix;
    patternMixSource = "members";
  } else if (companyMix.length > 0) {
    patternDistribution = companyMix;
    patternMixSource = "company";
  }

  const [posRows] = await pool.query<RowDataPacket[]>(
    `SELECT p.id, p.title FROM culture_org_chart_positions ocp
     INNER JOIN culture_positions p ON p.id = ocp.position_id
     WHERE ocp.org_chart_id = ?
     ORDER BY p.title`,
    [id],
  );
  const linkedPositions = posRows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
  }));

  return {
    ...base,
    memberCount,
    patternDistribution,
    patternMixSource,
    linkedPositions,
  };
}

export async function setOrgChartPositions(
  orgChartId: string,
  positionIds: string[],
): Promise<CultureOrgChartDetail | null> {
  const company = await defaultCompany();
  const pool = getPool();
  const detail = await getOrgChartDetail(orgChartId);
  if (!detail) return null;

  const unique = [...new Set(positionIds.filter(Boolean))];
  await pool.query(
    `DELETE ocp FROM culture_org_chart_positions ocp
     INNER JOIN culture_org_charts c ON c.id = ocp.org_chart_id
     WHERE ocp.org_chart_id = ? AND c.company_id = ?`,
    [orgChartId, company.id],
  );
  for (const pid of unique) {
    const [pos] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM culture_positions WHERE id = ? AND company_id = ? LIMIT 1`,
      [pid, company.id],
    );
    if (!pos[0]) continue;
    await pool.query(
      `INSERT INTO culture_org_chart_positions (org_chart_id, position_id) VALUES (?, ?)`,
      [orgChartId, pid],
    );
  }

  await pool.query(
    `DELETE m FROM culture_org_chart_members m
     INNER JOIN culture_org_charts c ON c.id = m.org_chart_id
     WHERE m.org_chart_id = ? AND c.company_id = ?`,
    [orgChartId, company.id],
  );
  await pool.query(
    `INSERT IGNORE INTO culture_org_chart_members (org_chart_id, survey_session_id)
     SELECT ocp.org_chart_id, s.id
     FROM culture_org_chart_positions ocp
     INNER JOIN culture_survey_sessions s ON s.company_id = ?
       AND s.status = 'complete'
       AND JSON_CONTAINS(s.position_ids_json, JSON_QUOTE(ocp.position_id), '$')
     WHERE ocp.org_chart_id = ?`,
    [company.id, orgChartId],
  );

  return getOrgChartDetail(orgChartId);
}

/** @deprecated Use getOrgChartDetail */
export async function getOrgChart(id: string): Promise<CultureOrgChart | null> {
  const detail = await getOrgChartDetail(id);
  return detail;
}

export async function listPortalUsers(): Promise<CulturePortalUser[]> {
  const company = await defaultCompany();
  const pool = getPool();
  const [rows] = await pool.query<PortalUserRow[]>(
    `SELECT id, external_id, name, email, city, access_level, is_admin, is_cfilter, last_login_at, source_created_at
     FROM culture_portal_users WHERE company_id = ? ORDER BY name ASC`,
    [company.id],
  );
  return rows.map((r) => ({
    id: r.id,
    externalId: r.external_id ?? null,
    name: r.name,
    email: r.email,
    city: r.city,
    accessLevel: r.access_level,
    isAdmin: Boolean(r.is_admin),
    isCfilter: Boolean(r.is_cfilter),
    lastLoginAt: toIso(r.last_login_at),
    sourceCreatedAt: toIso(r.source_created_at),
  }));
}

export async function getPortalUser(id: string): Promise<CulturePortalUser | null> {
  const users = await listPortalUsers();
  return users.find((u) => u.id === id) ?? null;
}