import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

function isDupKey(err: unknown): boolean {
  const e = err as { code?: string; errno?: number };
  return e?.code === "ER_DUP_ENTRY" || e?.errno === 1062;
}

/** Insert claim_key; false if this cron output was already sent for that bucket. */
export async function tryClaimCronSend(claimKey: string): Promise<boolean> {
  const key = String(claimKey || "").trim().slice(0, 191);
  if (!key) return false;
  try {
    await getPool().query(
      `INSERT INTO cron_send_claims (claim_key, claimed_at) VALUES (?, UTC_TIMESTAMP(3))`,
      [key]
    );
    return true;
  } catch (err) {
    if (isDupKey(err)) return false;
    throw err;
  }
}

/** Allow retry after a failed send (before any message went out). */
export async function releaseCronSendClaim(claimKey: string): Promise<void> {
  const key = String(claimKey || "").trim().slice(0, 191);
  if (!key) return;
  await getPool().query(`DELETE FROM cron_send_claims WHERE claim_key = ?`, [key]);
}

const AUTOMATED_SMS_SOURCES = new Set([
  "occasion",
  "survey",
  "reminder",
  "resolution",
  "broadcast",
  "campaign",
]);

/** Same driver + body from an automated job within the window — do not text twice. */
export async function hasRecentAutomatedDriverSms(opts: {
  driverId: string | number;
  body: string;
  source?: string;
  withinHours?: number;
}): Promise<boolean> {
  const driverId = String(opts.driverId || "").trim();
  const body = String(opts.body || "").trim();
  if (!driverId || !body) return false;
  const source = String(opts.source || "").trim();
  if (source && !AUTOMATED_SMS_SOURCES.has(source)) return false;

  const hours = Math.min(Math.max(opts.withinHours ?? 12, 1), 168);
  const pool = getPool();
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM driver_sms_messages
        WHERE driver_id = ?
          AND direction = 'outbound'
          AND body = ?
          AND source IN ('occasion','survey','reminder','resolution','broadcast','campaign')
          AND created_at >= DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? HOUR)
        LIMIT 1`,
      [driverId, body, hours]
    );
    return Boolean(rows[0]);
  } catch {
    return false;
  }
}