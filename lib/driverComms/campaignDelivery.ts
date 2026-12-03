import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";
import { getGhlMessageStatus, isGhlSmsConfigured } from "@/lib/retention/ghlSms";
import { isSmsHandsetDelivered } from "@/lib/retention/sms";

const TERMINAL = new Set([
  "delivered",
  "completed",
  "read",
  "failed",
  "undelivered",
]);

function normalizeStatus(raw: string): string {
  return String(raw || "").trim().toLowerCase();
}

export async function recordCampaignRecipientDelivery(
  campaignId: string,
  driverId: string,
  providerMessageId: string | null | undefined,
  deliveryStatus: string | null | undefined
): Promise<void> {
  const msgId = providerMessageId ? String(providerMessageId).trim() : "";
  if (!msgId) {
    await poolInsertBasic(campaignId, driverId);
    return;
  }
  const status = normalizeStatus(deliveryStatus || "pending");
  const pool = getPool();
  try {
    await pool.query(
      `INSERT INTO driver_comms_campaign_recipients
        (campaign_id, driver_id, provider_message_id, delivery_status)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         provider_message_id = VALUES(provider_message_id),
         delivery_status = VALUES(delivery_status)`,
      [campaignId, driverId, msgId, status]
    );
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) throw error;
    await poolInsertBasic(campaignId, driverId);
  }
}

async function poolInsertBasic(campaignId: string, driverId: string) {
  const pool = getPool();
  await pool.query(
    `INSERT IGNORE INTO driver_comms_campaign_recipients (campaign_id, driver_id)
     VALUES (?, ?)`,
    [campaignId, driverId]
  );
}

export async function syncCampaignDeliveredCount(campaignId: string): Promise<number> {
  const pool = getPool();
  let delivered = 0;
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS n
         FROM driver_comms_campaign_recipients
        WHERE campaign_id = ?
          AND delivery_status IN ('delivered', 'completed', 'read')`,
      [campaignId]
    );
    delivered = Number(rows[0]?.n || 0);
    await pool.query(
      `UPDATE driver_comms_campaigns SET delivered_count = ? WHERE id = ?`,
      [delivered, campaignId]
    );
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) throw error;
  }
  return delivered;
}

export async function refreshCampaignDeliveryForCampaign(
  campaignId: string
): Promise<{ updated: number; delivered: number }> {
  return refreshCampaignDeliveryStats({
    campaignId,
    limit: 500,
    lookbackDays: 30,
  });
}

/** Poll GHL for pending campaign SMS and refresh delivered_count on each campaign. */
export async function refreshCampaignDeliveryStats(opts?: {
  limit?: number;
  lookbackDays?: number;
  campaignId?: string;
}): Promise<{ polled: number; updated: number; campaigns: number }> {
  if (!isGhlSmsConfigured()) {
    return { polled: 0, updated: 0, campaigns: 0 };
  }
  const limit = Math.min(Math.max(opts?.limit ?? 150, 1), 500);
  const lookbackDays = Math.min(Math.max(opts?.lookbackDays ?? 14, 1), 90);
  const pool = getPool();
  let rows: RowDataPacket[];
  try {
    const campaignFilter = opts?.campaignId ? `AND r.campaign_id = ?` : "";
    const params: (string | number)[] = opts?.campaignId
      ? [lookbackDays, opts.campaignId, limit]
      : [lookbackDays, limit];
    const [result] = await pool.query<RowDataPacket[]>(
      `SELECT r.campaign_id, r.driver_id, r.provider_message_id, r.delivery_status
         FROM driver_comms_campaign_recipients r
         JOIN driver_comms_campaigns c ON c.id = r.campaign_id
        WHERE r.provider_message_id IS NOT NULL
          AND r.provider_message_id != ''
          AND (r.delivery_status IS NULL OR r.delivery_status NOT IN ('delivered','completed','read','failed','undelivered'))
          AND c.created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL ? DAY)
          ${campaignFilter}
        ORDER BY c.created_at DESC
        LIMIT ?`,
      params
    );
    rows = result;
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) throw error;
    return { polled: 0, updated: 0, campaigns: 0 };
  }

  const touched = new Set<string>();
  let updated = 0;
  for (const row of rows) {
    const campaignId = String(row.campaign_id);
    const driverId = String(row.driver_id);
    const messageId = String(row.provider_message_id);
    const prior = normalizeStatus(String(row.delivery_status || ""));
    let next = prior;
    try {
      const st = await getGhlMessageStatus(messageId);
      if (st.status) next = normalizeStatus(st.status);
    } catch {
      continue;
    }
    if (!next || next === prior) continue;
    if (TERMINAL.has(next) || isSmsHandsetDelivered(next) || next === "sent") {
      await pool.query(
        `UPDATE driver_comms_campaign_recipients
            SET delivery_status = ?
          WHERE campaign_id = ? AND driver_id = ?`,
        [next, campaignId, driverId]
      );
      touched.add(campaignId);
      updated += 1;
    }
  }

  for (const id of touched) {
    await syncCampaignDeliveredCount(id);
  }

  return { polled: rows.length, updated, campaigns: touched.size };
}