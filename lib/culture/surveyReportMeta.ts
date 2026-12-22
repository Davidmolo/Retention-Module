import type { Pool } from "mysql2/promise";
import type { RowDataPacket } from "mysql2";
import { cultureLogoPath } from "./brand";
import type { CultureSurveySession } from "./types";

export type SurveyReportMeta = {
  companyName: string;
  companySlug?: string;
  logoPath: string;
  surveyType: "General" | "Applicant";
  administeredBy: string | null;
  locationLabel: string;
  referrer: string;
  surveyDisplayId: string;
};

export function surveyDisplayId(session: {
  id: string;
  externalId: string | null;
}): string {
  return session.externalId?.trim() || session.id;
}

/** Report survey ID (general format, e.g. WSA-2026-1102). */
export function redesignSurveyId(displayId: string, completedAt?: string | null): string {
  const d = completedAt ? new Date(completedAt) : new Date();
  const year = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const roundTest = displayId.trim().match(/^R(\d+)T(\d+)$/i);
  if (roundTest) {
    const suffix = String(Number(roundTest[1]) * 100 + Number(roundTest[2])).padStart(4, "0");
    return `WSA-${year}-${suffix}`;
  }
  const fromLabel = displayId.match(/(\d{4,6})$/);
  if (fromLabel) return `WSA-${year}-${fromLabel[1]}`;
  const alnum = displayId.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const tail = (alnum.match(/\d{4,6}$/)?.[0] ?? (alnum.slice(-6) || "0000")).slice(-6);
  const suffix = /^\d+$/.test(tail) ? tail.padStart(4, "0") : tail;
  return `WSA-${year}-${suffix}`;
}

export function surveyTypeFromSession(
  positionIds: string[],
  category?: string | null,
): "General" | "Applicant" {
  if (category === "applicant") return "Applicant";
  if (category === "general") return "General";
  return positionIds.length > 0 ? "Applicant" : "General";
}

export async function loadSurveyReportMeta(
  pool: Pool,
  row: {
    id: string;
    external_id?: string | null;
    company_id: string;
    invitation_id: string | null;
    position_ids_json: unknown;
  },
): Promise<SurveyReportMeta> {
  const positionIds = (() => {
    try {
      const p = row.position_ids_json;
      return Array.isArray(p) ? (p as string[]) : [];
    } catch {
      return [];
    }
  })();

  const [companies] = await pool.query<RowDataPacket[]>(
    `SELECT name, slug, logo_path FROM culture_companies WHERE id = ? LIMIT 1`,
    [row.company_id],
  );
  const co = companies[0];
  const companyName = String(co?.name ?? "XXII Century, Inc.");
  const companySlug = co?.slug ? String(co.slug) : undefined;
  const logoPath = cultureLogoPath(
    co?.logo_path ? String(co.logo_path) : null,
    companySlug,
  );

  let category: string | null = null;
  let administeredBy: string | null = null;

  if (row.invitation_id) {
    const [invRows] = await pool.query<RowDataPacket[]>(
      `SELECT category, created_by_user_id FROM culture_invitations WHERE id = ? LIMIT 1`,
      [row.invitation_id],
    );
    const inv = invRows[0];
    if (inv) {
      category = inv.category ? String(inv.category) : null;
      const uid = inv.created_by_user_id;
      if (uid != null) {
        const [users] = await pool.query<RowDataPacket[]>(
          `SELECT username FROM users WHERE id = ? LIMIT 1`,
          [uid],
        );
        administeredBy = users[0]?.username ? String(users[0].username) : null;
      }
    }
  }

  return {
    companyName,
    companySlug,
    logoPath,
    surveyType: surveyTypeFromSession(positionIds, category),
    administeredBy,
    locationLabel: "Not provided",
    referrer: "Not provided",
    surveyDisplayId: surveyDisplayId({
      id: row.id,
      externalId: row.external_id ?? null,
    }),
  };
}

export function metaForSession(
  session: CultureSurveySession,
  extras?: Pick<SurveyReportMeta, "logoPath" | "companySlug">,
): SurveyReportMeta {
  const slug = extras?.companySlug ?? session.companySlug;
  return {
    companyName: session.companyName ?? "XXII Century, Inc.",
    companySlug: slug,
    logoPath:
      extras?.logoPath ??
      cultureLogoPath(null, slug ?? "xxii"),
    surveyType: session.surveyType ?? surveyTypeFromSession(session.positionIds),
    administeredBy: session.administeredBy ?? null,
    locationLabel: session.locationLabel ?? "Not provided",
    referrer: session.referrer ?? "Not provided",
    surveyDisplayId: surveyDisplayId(session),
  };
}