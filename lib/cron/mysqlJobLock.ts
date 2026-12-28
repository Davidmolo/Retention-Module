import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

/** One outbound messaging cron at a time (retention SMS, detention digests, fleet campaigns). */
const OUTBOUND_MESSAGING_JOB_LOCK = "gp_outbound_messaging_job_v1";

function jobLockEnabled(): boolean {
  const raw = (process.env.GP_OUTBOUND_JOB_LOCK || "true").toLowerCase().trim();
  return !["0", "false", "off", "no"].includes(raw);
}

export async function withOutboundMessagingLock<T>(
  label: string,
  fn: () => Promise<T>
): Promise<{ ran: true; result: T } | { ran: false }> {
  if (!jobLockEnabled()) {
    const result = await fn();
    return { ran: true, result };
  }

  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT GET_LOCK(?, 0) AS got",
    [OUTBOUND_MESSAGING_JOB_LOCK]
  );
  if (!Number(rows[0]?.got)) {
    console.log(
      `[cron-lock] SKIP ${label} — another outbound messaging job holds the lock`
    );
    return { ran: false };
  }
  try {
    const result = await fn();
    return { ran: true, result };
  } finally {
    await pool.query("SELECT RELEASE_LOCK(?)", [OUTBOUND_MESSAGING_JOB_LOCK]);
  }
}

/** @deprecated use withOutboundMessagingLock */
export const withRetentionOutboundLock = withOutboundMessagingLock;