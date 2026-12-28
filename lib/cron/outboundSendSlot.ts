import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

const SEND_SLOT_LOCK = "gp_outbound_send_slot_v1";

function slotEnabled(): boolean {
  const raw = (process.env.GP_OUTBOUND_SEND_SLOT || "true").toLowerCase().trim();
  return !["0", "false", "off", "no"].includes(raw);
}

function waitSeconds(): number {
  const raw = Number(process.env.GP_OUTBOUND_SEND_WAIT_SEC);
  if (Number.isFinite(raw) && raw >= 0) {
    return Math.min(raw, 600);
  }
  return 300;
}

/** One live SMS or email at a time cluster-wide (queued; does not drop sends). */
export async function withOutboundSendSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (!slotEnabled()) return fn();

  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT GET_LOCK(?, ?) AS got",
    [SEND_SLOT_LOCK, waitSeconds()]
  );
  if (!Number(rows[0]?.got)) {
    throw new Error(
      "Outbound send slot busy — another SMS/email is in flight (increase GP_OUTBOUND_SEND_WAIT_SEC or retry)"
    );
  }
  try {
    return await fn();
  } finally {
    await pool.query("SELECT RELEASE_LOCK(?)", [SEND_SLOT_LOCK]);
  }
}