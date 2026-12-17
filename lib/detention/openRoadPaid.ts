/** Numeric id after `/loads/` — SUBSTRING_INDEX works on MySQL 5.7 / MariaDB (no REGEXP_SUBSTR capture args). */
const loadIdFromLinkSql = (detentionAlias: string) =>
  `CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(${detentionAlias}.load_link, '/loads/', -1), '/', 1) AS UNSIGNED)`;

/** Match gp_load on detention row, or OpenRoad load id from manual load_link. */
export const OPENROAD_LOAD_MATCH_SQL = `(
  l.gp_load IS NOT NULL
  AND REPLACE(REPLACE(TRIM(l.gp_load), '#', ''), ' ', '') =
      REPLACE(REPLACE(TRIM(d.load_number), '#', ''), ' ', '')
) OR (
  d.load_link IS NOT NULL
  AND d.load_link LIKE '%/loads/%'
  AND l.id = ${loadIdFromLinkSql("d")}
)`;

const OPENROAD_DETENTION_SQL = `
  (SELECT lf.detention_sum
     FROM loads l
     INNER JOIN load_financials lf ON lf.load_id = l.id
    WHERE ${OPENROAD_LOAD_MATCH_SQL}
    ORDER BY l.id DESC
    LIMIT 1)`;

export { OPENROAD_DETENTION_SQL };

export function openRoadLoadMatchSql(detentionAlias = "d"): string {
  if (detentionAlias === "d") return OPENROAD_LOAD_MATCH_SQL;
  return OPENROAD_LOAD_MATCH_SQL.replaceAll("d.", `${detentionAlias}.`);
}

/** Received/admin $ on Paid rows — used for OpenRoad compare. */
export function adminOpenRoadAmount(opts: {
  status: string;
  settledAmount: number | null;
  amount: number | null;
}): number | null {
  if (String(opts.status || "") !== "Paid") return null;
  const v = opts.settledAmount ?? opts.amount;
  return v != null && Number.isFinite(v) ? v : null;
}

/** @deprecated use adminOpenRoadAmount */
export function adminPaidAmount(opts: {
  status: string;
  settledAmount: number | null;
  amount: number | null;
}): number | null {
  return adminOpenRoadAmount(opts);
}

/** OpenRoad load_financials.detention_sum on a matched load (Mantas: no dispatcher fine). */
export function openRoadLoadHasDetention(
  openRoadDetention: number | null | undefined
): boolean {
  const v = openRoadDetention == null ? null : Number(openRoadDetention);
  return v != null && Number.isFinite(v) && v >= 0.02;
}

/** false = OR mismatch label on the board; null = not applicable (non-Paid). */
export function openRoadPaidMatch(
  status: string,
  adminAmount: number | null,
  openRoadDetention: number | null
): boolean | null {
  if (String(status || "") !== "Paid") return null;
  if (adminAmount == null || adminAmount < 0.02) return null;
  if (openRoadDetention == null || !Number.isFinite(openRoadDetention)) {
    return false;
  }
  return Math.abs(adminAmount - openRoadDetention) < 0.02;
}

export const OPENROAD_ADMIN_AMOUNT_SQL = `CASE
  WHEN d.status = 'Paid' THEN COALESCE(d.settled_amount, d.amount, 0)
  ELSE 0
END`;

/** True when the board would show the OR mismatch label (Paid only). */
export const OPENROAD_MISMATCH_SQL = `(
  d.status = 'Paid'
  AND (${OPENROAD_ADMIN_AMOUNT_SQL}) >= 0.02
  AND (
    ${OPENROAD_DETENTION_SQL} IS NULL
    OR ABS((${OPENROAD_ADMIN_AMOUNT_SQL}) - COALESCE(${OPENROAD_DETENTION_SQL}, 0)) >= 0.02
  )
)`;