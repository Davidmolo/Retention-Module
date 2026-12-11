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

const OPEN_ROAD_COMPARE_STATUSES = new Set(["Paid", "Approved", "Submitted"]);

/** Admin $ to compare to OpenRoad detention_sum for the same load. */
export function adminOpenRoadAmount(opts: {
  status: string;
  settledAmount: number | null;
  amount: number | null;
}): number | null {
  const status = String(opts.status || "");
  if (!OPEN_ROAD_COMPARE_STATUSES.has(status)) return null;
  const v =
    status === "Paid"
      ? opts.settledAmount ?? opts.amount
      : opts.amount;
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

/** false = flag on the board; null = no comparison for this row. */
export function openRoadPaidMatch(
  status: string,
  adminAmount: number | null,
  openRoadDetention: number | null
): boolean | null {
  const st = String(status || "");
  if (!OPEN_ROAD_COMPARE_STATUSES.has(st)) return null;
  if (adminAmount == null || adminAmount < 0.02) return null;
  if (openRoadDetention == null || !Number.isFinite(openRoadDetention)) {
    return false;
  }
  return Math.abs(adminAmount - openRoadDetention) < 0.02;
}

export const OPENROAD_ADMIN_AMOUNT_SQL = `CASE
  WHEN d.status = 'Paid' THEN COALESCE(d.settled_amount, d.amount, 0)
  ELSE COALESCE(d.amount, 0)
END`;