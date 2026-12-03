import { nanoid } from "nanoid";
import type { RowDataPacket } from "mysql2";
import { getPool } from "@/lib/db";

const URL_RE = /https?:\/\/[^\s<>"')\]]+/gi;

/** Distinct http(s) URLs in SMS body, in order of first appearance. */
export function extractHttpUrls(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const match of text.matchAll(URL_RE)) {
    let url = match[0].replace(/[.,;:!?)]+$/g, "");
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

export function appPublicBase(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://v2.goxxii.com").replace(
    /\/$/,
    ""
  );
}

/** Replace each URL with a short /c/{token} link; rows stored for click counts. */
export async function buildTrackedSmsBody(
  campaignId: string,
  body: string
): Promise<{ body: string; linkCount: number }> {
  const urls = extractHttpUrls(body);
  if (!urls.length) return { body, linkCount: 0 };
  const pool = getPool();
  const base = appPublicBase();
  let out = body;
  for (const original of urls) {
    const token = nanoid(10);
    const id = nanoid(16);
    try {
      await pool.query(
        `INSERT INTO driver_comms_campaign_links
          (id, campaign_id, original_url, token)
         VALUES (?, ?, ?, ?)`,
        [id, campaignId, original, token]
      );
    } catch (error) {
      if (!/driver_comms_campaign_links|Unknown table/i.test(String(error))) {
        throw error;
      }
      return { body, linkCount: 0 };
    }
    const short = `${base}/c/${token}`;
    out = out.split(original).join(short);
  }
  return { body: out, linkCount: urls.length };
}

export async function recordCampaignLinkClick(
  token: string
): Promise<string | null> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT original_url FROM driver_comms_campaign_links WHERE token = ? LIMIT 1`,
    [token]
  );
  const url = rows[0]?.original_url;
  if (!url) return null;
  await pool.query(
    `UPDATE driver_comms_campaign_links SET click_count = click_count + 1 WHERE token = ?`,
    [token]
  );
  return String(url);
}

export async function campaignClickTotal(campaignId: string): Promise<number> {
  const pool = getPool();
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COALESCE(SUM(click_count), 0) AS clicks
         FROM driver_comms_campaign_links
        WHERE campaign_id = ?`,
      [campaignId]
    );
    return Number(rows[0]?.clicks || 0);
  } catch {
    return 0;
  }
}