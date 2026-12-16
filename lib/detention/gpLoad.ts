import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";
import {
  isCenturyGpLoadNumber,
  normalizeGpLoadKey,
  parseOpenRoadLoadIdFromUrl,
} from "@/lib/detention/gpLoadFormat";

export {
  CENTURY_GP_LOAD_RE,
  isCenturyGpLoadNumber,
  normalizeGpLoadKey,
  parseOpenRoadLoadIdFromUrl,
} from "@/lib/detention/gpLoadFormat";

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