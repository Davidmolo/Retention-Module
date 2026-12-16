import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

/** Century / GP load format (same as automatic detention emails). */
export const CENTURY_GP_LOAD_RE = /^\d{4}-\d{5}$/;

export function normalizeGpLoadKey(raw: string): string {
  return raw.trim().replace(/^#/, "").replace(/\s+/g, "");
}

export function isCenturyGpLoadNumber(raw: string): boolean {
  return CENTURY_GP_LOAD_RE.test(normalizeGpLoadKey(raw));
}

export function parseOpenRoadLoadIdFromUrl(url: string): number | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    const m = u.pathname.match(/\/loads\/(\d+)/i);
    if (!m) return null;
    const id = Number(m[1]);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

export async function gpLoadForOpenRoadLoadId(
  loadId: number
): Promise<string | null> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT TRIM(gp_load) AS gp_load FROM loads WHERE id = ? LIMIT 1`,
    [loadId]
  );
  const gp = rows[0]?.gp_load;
  return gp == null ? null : String(gp).trim() || null;
}

/** Century gp_load from mandatory OpenRoad load link (TMS), with manual fallback. */
export async function resolveManualDetentionLoadNumber(opts: {
  loadNumber?: string;
  loadLink: string;
}): Promise<string> {
  const loadId = parseOpenRoadLoadIdFromUrl(opts.loadLink);
  if (!loadId) {
    const err = new Error(
      "OpenRoad load link must point to a load (…/loads/{id})."
    );
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  const fromTms = await gpLoadForOpenRoadLoadId(loadId);
  if (fromTms) {
    return normalizeGpLoadKey(fromTms);
  }

  const entered = normalizeGpLoadKey(opts.loadNumber || "");
  if (isCenturyGpLoadNumber(entered)) return entered;

  const err = new Error(
    "Could not find this OpenRoad load in TMS yet. Run Sync TMS loads, refresh, and try again — or type the Century load # (2612-xxxxx) from OpenRoad, not the customer load #."
  );
  (err as Error & { status?: number }).status = 400;
  throw err;
}