import { mkdir, readFile, readdir, writeFile } from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { getGpAdapter } from "@/lib/adapters/gp";
import { getPool } from "@/lib/db";
import { isRetentionExcludedDriverId } from "@/lib/retention/rosterExclusions";
import {
  refreshCampaignDeliveryForCampaign,
  recordCampaignRecipientDelivery,
} from "@/lib/driverComms/campaignDelivery";
import {
  buildTrackedSmsBody,
  campaignClickTotal,
} from "@/lib/driverComms/linkTracking";
import { isSmsHandsetDelivered, sendSms } from "@/lib/retention/sms";
import { retentionStore } from "@/lib/retention/store";

export type CampaignSummary = {
  id: string;
  title: string;
  body: string;
  createdByName: string;
  createdByUserId: number;
  sentCount: number;
  deliveredCount: number;
  failedCount: number;
  skippedCount: number;
  clickCount: number;
  replyCount: number;
  unseenCount: number;
  createdAt: string;
  status: string;
  scheduledAt: string | null;
};

function notifyEmail(username: string): string | null {
  const value = username.trim();
  return value.includes("@") ? value : null;
}

export async function listCampaigns(): Promise<CampaignSummary[]> {
  try {
    await sendDueCampaigns();
  } catch (error) {
    console.error("[campaigns] due send", (error as Error).message);
  }
  const pool = getPool();
  const replyCounts = `(SELECT COUNT(*) FROM driver_comms_campaign_replies r WHERE r.campaign_id = c.id) AS reply_count,
            (SELECT COUNT(*) FROM driver_comms_campaign_replies r WHERE r.campaign_id = c.id AND r.seen_at IS NULL) AS unseen_count`;
  const clickSum = `(SELECT COALESCE(SUM(l.click_count), 0) FROM driver_comms_campaign_links l WHERE l.campaign_id = c.id) AS click_count`;
  const countsWithClicks = `${replyCounts},
            ${clickSum}
       FROM driver_comms_campaigns c
      ORDER BY c.created_at DESC`;
  const countsRepliesOnly = `${replyCounts}
       FROM driver_comms_campaigns c
      ORDER BY c.created_at DESC`;
  const base = `SELECT c.id, c.title, c.body, c.created_by_name, c.created_by_user_id,
            c.sent_count, c.created_at`;
  let rows: RowDataPacket[];
  try {
    const [rich] = await pool.query<RowDataPacket[]>(
      `${base}, c.failed_count, c.skipped_count, c.delivered_count, c.status, c.scheduled_at, ${countsWithClicks}`
    );
    rows = rich;
  } catch {
    try {
      const [mid] = await pool.query<RowDataPacket[]>(
        `${base}, c.status, c.scheduled_at, ${countsWithClicks}`
      );
      rows = mid;
    } catch {
      try {
        const [plain] = await pool.query<RowDataPacket[]>(
          `${base}, ${countsWithClicks}`
        );
        rows = plain;
      } catch {
        const [minimal] = await pool.query<RowDataPacket[]>(
          `${base}, ${countsRepliesOnly}`
        );
        rows = minimal;
      }
    }
  }
  return rows.map((row) => ({
    id: String(row.id),
    title: String(row.title || ""),
    body: String(row.body || ""),
    createdByName: String(row.created_by_name || ""),
    createdByUserId: Number(row.created_by_user_id || 0),
    sentCount: Number(row.sent_count || 0),
    deliveredCount: Number(row.delivered_count || 0),
    failedCount: Number(row.failed_count || 0),
    skippedCount: Number(row.skipped_count || 0),
    clickCount: Number(row.click_count || 0),
    replyCount: Number(row.reply_count || 0),
    unseenCount: Number(row.unseen_count || 0),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : "",
    status: String(row.status || "sent"),
    scheduledAt: row.scheduled_at ? new Date(row.scheduled_at).toISOString() : null,
  }));
}

export async function createCampaign(input: {
  title: string;
  body: string;
  userId: number;
  userName: string;
  username: string;
  driverIds?: string[] | null;
  scheduledAt?: string | null;
  files?: { buffer: Buffer; filename: string; contentType: string }[];
}) {
  const body = input.body.trim();
  if (!body) {
    const err = new Error("Message text is required");
    (err as Error & { status?: number }).status = 400;
    throw err;
  }
  const title = input.title.trim() || body.slice(0, 80);
  const id = nanoid(16);
  const when = input.scheduledAt ? new Date(input.scheduledAt) : null;
  const later = Boolean(when && when.getTime() > Date.now());
  const pool = getPool();
  if (input.files?.length) {
    const dir = path.join(process.cwd(), "data", "campaign-media", id);
    await mkdir(dir, { recursive: true });
    const saved = [];
    for (const file of input.files) {
      const safe = file.filename.replace(/[^\w.\-]+/g, "_") || "file";
      await writeFile(path.join(dir, safe), file.buffer);
      saved.push({ filename: safe, contentType: file.contentType });
    }
    await writeFile(path.join(dir, "manifest.json"), JSON.stringify(saved));
  }
  const notify = notifyEmail(input.username);
  const scheduleSql = later && when ? when.toISOString().slice(0, 23).replace("T", " ") : null;
  const driverJson = input.driverIds?.length ? JSON.stringify(input.driverIds) : null;
  try {
    await pool.query(
      `INSERT INTO driver_comms_campaigns
        (id, title, body, created_by_user_id, created_by_name, notify_email, sent_count,
         scheduled_at, status, driver_ids_json)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
      [id, title, body, input.userId, input.userName, notify, scheduleSql, later ? "scheduled" : "sent", driverJson]
    );
  } catch (error) {
    const msg = String(error);
    if (!/Unknown column/i.test(msg)) throw error;
    await pool.query(
      `INSERT INTO driver_comms_campaigns
        (id, title, body, created_by_user_id, created_by_name, notify_email, sent_count)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [id, title, body, input.userId, input.userName, notify]
    );
    if (later) {
      const err = new Error(
        "Scheduled campaigns need database migration 060_campaign_schedule.sql. Send now or run db:migrate."
      );
      (err as Error & { status?: number }).status = 503;
      throw err;
    }
  }
  if (later) return { id, title, sent: 0, skipped: 0, failed: 0, scheduled: true };
  // Send in background — syncing dozens of GHL SMS can exceed nginx read timeout (HTML 504).
  void deliverCampaign(id).catch((error) => {
    console.error("[campaigns] background deliver", (error as Error).message);
  });
  return {
    id,
    title,
    sent: 0,
    delivered: 0,
    skipped: 0,
    failed: 0,
    trackedLinks: 0,
    scheduled: false,
    sending: true,
  };
}

async function campaignFiles(id: string) {
  const dir = path.join(process.cwd(), "data", "campaign-media", id);
  const names = (await readdir(dir).catch(() => [] as string[])).filter(
    (name) => name !== "manifest.json"
  );
  const raw = await readFile(path.join(dir, "manifest.json"), "utf8").catch(() => "[]");
  let listed: { filename: string; contentType: string }[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) listed = parsed;
  } catch {
    listed = [];
  }
  const types = new Map(listed.map((file) => [file.filename, file.contentType]));
  const files = [];
  for (const filename of names) {
    files.push({
      buffer: await readFile(path.join(dir, filename)),
      filename,
      contentType: types.get(filename) || "application/octet-stream",
    });
  }
  return files;
}

async function deliverCampaign(id: string) {
  const pool = getPool();
  let locked: ResultSetHeader;
  try {
    [locked] = await pool.query<ResultSetHeader>(
      `UPDATE driver_comms_campaigns
          SET status = 'sent', sent_count = -1
        WHERE id = ? AND sent_count = 0
          AND (scheduled_at IS NULL OR scheduled_at <= UTC_TIMESTAMP(3))`,
      [id]
    );
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) throw error;
    [locked] = await pool.query<ResultSetHeader>(
      `UPDATE driver_comms_campaigns SET sent_count = -1 WHERE id = ? AND sent_count = 0`,
      [id]
    );
  }
  if (!locked.affectedRows) {
    return { id, title: "", sent: 0, skipped: 0, failed: 0, scheduled: false };
  }
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT title, body, created_by_name, driver_ids_json FROM driver_comms_campaigns WHERE id = ?`,
    [id]
  );
  const row = rows[0];
  const title = String(row?.title || "");
  const rawBody = String(row?.body || "");
  const { body, linkCount } = await buildTrackedSmsBody(id, rawBody);
  if (body !== rawBody) {
    await pool.query(`UPDATE driver_comms_campaigns SET body = ? WHERE id = ?`, [
      body,
      id,
    ]);
  }
  let chosen: string[] | null = null;
  if (row?.driver_ids_json) {
    try {
      const parsed = JSON.parse(String(row.driver_ids_json));
      if (Array.isArray(parsed) && parsed.length) chosen = parsed.map(String);
    } catch {
      chosen = null;
    }
  }
  const idFilter = chosen ? new Set(chosen) : null;
  const all = await getGpAdapter().listDrivers({ includeInactive: false });
  const targets = all.filter((driver) => {
    if (isRetentionExcludedDriverId(driver.id)) return false;
    if (idFilter && !idFilter.has(String(driver.id))) return false;
    return Boolean(driver.phone?.trim());
  });
  const files = await campaignFiles(id);
  let sent = 0;
  let delivered = 0;
  let skipped = 0;
  let failed = 0;
  for (const driver of targets) {
    if (await retentionStore.isOptedOut(driver.phone)) {
      skipped += 1;
      continue;
    }
    const sms = await sendSms(driver.phone, body, {
      contactName: driver.name,
      driverId: driver.id,
      source: "campaign",
      sentBy: String(row?.created_by_name || "System"),
      files,
    });
    if (!sms.ok) {
      failed += 1;
      continue;
    }
    sent += 1;
    if (isSmsHandsetDelivered(sms.deliveryStatus)) {
      delivered += 1;
    }
    await recordCampaignRecipientDelivery(
      id,
      String(driver.id),
      sms.providerMessageId,
      sms.deliveryStatus
    );
  }
  try {
    await pool.query(
      `UPDATE driver_comms_campaigns
          SET sent_count = ?, delivered_count = ?, failed_count = ?, skipped_count = ?, status = 'sent'
        WHERE id = ?`,
      [sent, delivered, failed, skipped, id]
    );
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) throw error;
    try {
      await pool.query(
        `UPDATE driver_comms_campaigns
            SET sent_count = ?, failed_count = ?, skipped_count = ?, status = 'sent'
          WHERE id = ?`,
        [sent, failed, skipped, id]
      );
    } catch {
      await pool.query(
        `UPDATE driver_comms_campaigns SET sent_count = ?, status = 'sent' WHERE id = ?`,
        [sent, id]
      );
    }
  }
  try {
    const refreshed = await refreshCampaignDeliveryForCampaign(id);
    delivered = refreshed.delivered;
    await pool.query(
      `UPDATE driver_comms_campaigns SET delivered_count = ? WHERE id = ?`,
      [delivered, id]
    );
  } catch (error) {
    if (!/Unknown column/i.test(String(error))) {
      console.error("[campaigns] delivery refresh", (error as Error).message);
    }
  }

  return {
    id,
    title,
    sent,
    delivered,
    skipped,
    failed,
    trackedLinks: linkCount,
    scheduled: false,
  };
}

export async function sendDueCampaigns() {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id FROM driver_comms_campaigns
      WHERE status = 'scheduled' AND scheduled_at IS NOT NULL
        AND scheduled_at <= UTC_TIMESTAMP(3)`
  );
  for (const row of rows) await deliverCampaign(String(row.id));
}

export async function getCampaign(id: string, viewerUserId: number) {
  const pool = getPool();
  let rows: RowDataPacket[];
  try {
    [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, title, body, created_by_name, created_by_user_id, sent_count,
              delivered_count, failed_count, skipped_count, status, scheduled_at, created_at
         FROM driver_comms_campaigns WHERE id = ? LIMIT 1`,
      [id]
    );
  } catch {
    [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, title, body, created_by_name, created_by_user_id, sent_count, created_at
         FROM driver_comms_campaigns WHERE id = ? LIMIT 1`,
      [id]
    );
  }
  const campaign = rows[0];
  if (!campaign) return null;
  const mine = Number(campaign.created_by_user_id) === viewerUserId;
  if (mine) {
    await pool.query(
      `UPDATE driver_comms_campaign_replies
          SET seen_at = CURRENT_TIMESTAMP(3)
        WHERE campaign_id = ? AND seen_at IS NULL`,
      [id]
    );
  }
  const [replies] = await pool.query<RowDataPacket[]>(
    `SELECT id, driver_id, body, created_at
       FROM driver_comms_campaign_replies
      WHERE campaign_id = ?
      ORDER BY created_at DESC`,
    [id]
  );
  const drivers = await getGpAdapter().listDrivers({ includeInactive: true });
  const names = new Map(drivers.map((d) => [String(d.id), d.name]));
  const clickCount = await campaignClickTotal(id);
  const [replyCountRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS c FROM driver_comms_campaign_replies WHERE campaign_id = ?`,
    [id]
  );
  const replyCount = Number(replyCountRows[0]?.c || 0);
  return {
    id: String(campaign.id),
    title: String(campaign.title),
    body: String(campaign.body),
    createdByName: String(campaign.created_by_name),
    mine,
    sentCount: Number(campaign.sent_count || 0),
    deliveredCount: Number(campaign.delivered_count || 0),
    failedCount: Number(campaign.failed_count || 0),
    skippedCount: Number(campaign.skipped_count || 0),
    clickCount,
    replyCount,
    status: String(campaign.status || "sent"),
    scheduledAt: campaign.scheduled_at
      ? new Date(campaign.scheduled_at).toISOString()
      : null,
    createdAt: campaign.created_at
      ? new Date(campaign.created_at).toISOString()
      : "",
    replies: replies.map((row) => ({
      id: String(row.id),
      driverId: String(row.driver_id),
      driverName: names.get(String(row.driver_id)) || `Driver ${row.driver_id}`,
      body: String(row.body || ""),
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : "",
    })),
  };
}

/** A reply belongs to the latest campaign sent to that driver. Email only its creator. */
export async function recordCampaignReply(driverId: string, body: string) {
  const text = body.trim();
  if (!driverId || !text) return;
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT c.id, c.title, c.notify_email, c.created_by_name
       FROM driver_comms_campaign_recipients r
       JOIN driver_comms_campaigns c ON c.id = r.campaign_id
      WHERE r.driver_id = ?
      ORDER BY c.created_at DESC
      LIMIT 1`,
    [driverId]
  );
  const campaign = rows[0];
  if (!campaign) return;
  const [insert] = await pool.query<ResultSetHeader>(
    `INSERT INTO driver_comms_campaign_replies (id, campaign_id, driver_id, body)
     VALUES (?, ?, ?, ?)`,
    [nanoid(16), String(campaign.id), driverId, text]
  );
  if (!insert.affectedRows) return;
  const email = String(campaign.notify_email || "").trim();
  if (!email) return;
  const { sendRetentionEmail } = await import("@/lib/retention/email");
  const drivers = await getGpAdapter().listDrivers({ includeInactive: true });
  const name =
    drivers.find((d) => String(d.id) === String(driverId))?.name || "A driver";
  await sendRetentionEmail({
    to: email,
    subject: `Reply to your campaign: ${campaign.title}`,
    text: `${name} replied to your campaign "${campaign.title}":\n\n${text}`,
    driverId,
  });
}
