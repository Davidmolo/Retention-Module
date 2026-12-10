const OPENROAD_DETENTION_SQL = `
  (SELECT lf.detention_sum
     FROM loads l
     INNER JOIN load_financials lf ON lf.load_id = l.id
    WHERE l.gp_load IS NOT NULL
      AND REPLACE(REPLACE(TRIM(l.gp_load), '#', ''), ' ', '') =
          REPLACE(REPLACE(TRIM(d.load_number), '#', ''), ' ', '')
    ORDER BY l.id DESC
    LIMIT 1)`;

export { OPENROAD_DETENTION_SQL };

export function adminPaidAmount(opts: {
  status: string;
  settledAmount: number | null;
  amount: number | null;
}): number | null {
  if (String(opts.status || "") !== "Paid") return null;
  const v = opts.settledAmount ?? opts.amount;
  return v != null && Number.isFinite(v) ? v : null;
}

export function openRoadPaidMatch(
  status: string,
  adminPaid: number | null,
  openRoadDetention: number | null
): boolean | null {
  if (String(status || "") !== "Paid") return null;
  if (adminPaid == null || openRoadDetention == null) return null;
  return Math.abs(adminPaid - openRoadDetention) < 0.02;
}