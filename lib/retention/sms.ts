/**
 * Retention SMS sender.
 *
 * IMPORTANT: XXII Century and AZFS are separate companies.
 * Retention (XXII Century) must use XXII Century GHL location credentials —
 * do NOT reuse AZFS/FMS GHL keys.
 *
 * Providers (RETENTION_SMS_PROVIDER):
 *   - ghl     → GoHighLevel Conversations SMS (XXII Century location)
 *   - twilio  → Twilio REST (optional fallback)
 *   - auto    → GHL if configured, else Twilio, else mock (default)
 *
 * GHL (XXII Century): GHL_LOCATION_ID, GHL_PRIVATE_INTEGRATION_KEY, GHL_API_VERSION
 * Twilio (optional): TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_PHONE
 */

import { hasRecentAutomatedDriverSms } from "@/lib/cron/cronSendDedup";
import { withOutboundSendSlot } from "@/lib/cron/outboundSendSlot";
import {
  isGhlSmsConfigured,
  sendGhlSms,
} from "./ghlSms";
import { composeLoggedSmsBody } from "@/lib/driverComms/smsMedia";
import { logDriverSms } from "@/lib/driverComms/smsLog";

export type SmsSendResult = {
  ok: boolean;
  mocked: boolean;
  provider: "ghl" | "twilio" | "mock";
  providerMessageId: string | null;
  /** GHL poll result; Twilio/mock usually empty. */
  deliveryStatus?: string;
  error?: string;
  attachmentUrls?: string[];
};

export function isSmsHandsetDelivered(status: string | undefined | null): boolean {
  const s = String(status || "").toLowerCase();
  return s === "delivered" || s === "completed" || s === "read";
}

export type SmsMediaUpload = {
  buffer: Buffer;
  filename: string;
  contentType: string;
};

export type SmsSendOptions = {
  /** Used when creating a new GHL contact for this phone. */
  contactName?: string;
  /** When set, successful sends are logged to the driver SMS thread. */
  driverId?: string | number;
  source?: string;
  sentBy?: string | null;
  /** Public media URLs already hosted (optional). */
  attachments?: string[];
  /** Files to upload via GHL then attach as MMS / media links. */
  files?: SmsMediaUpload[];
};

function envFirst(...keys: string[]): string {
  for (const k of keys) {
    const v = process.env[k]?.trim();
    if (v) return v;
  }
  return "";
}

/** Same rules as FMS utils/phoneNormalize.js */
export function normalizePhoneE164(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (trimmed.startsWith("+")) return `+${digits}`;
  return `+${digits}`;
}

export function isTwilioConfigured(): boolean {
  const sid = envFirst("TWILIO_ACCOUNT_SID");
  const token = envFirst("TWILIO_AUTH_TOKEN");
  const from = envFirst(
    "TWILIO_FROM_PHONE",
    "TWILIO_PHONE_NUMBER",
    "TWILIO_FROM_NUMBER"
  );
  return Boolean(sid && token && from);
}

function resolveProvider(): "ghl" | "twilio" | "mock" {
  const raw = (process.env.RETENTION_SMS_PROVIDER || "auto").toLowerCase().trim();
  if (raw === "ghl") return isGhlSmsConfigured() ? "ghl" : "mock";
  if (raw === "twilio") return isTwilioConfigured() ? "twilio" : "mock";
  // auto
  if (isGhlSmsConfigured()) return "ghl";
  if (isTwilioConfigured()) return "twilio";
  return "mock";
}

async function sendViaTwilio(
  dest: string,
  body: string,
  attachmentUrls: string[] = []
): Promise<SmsSendResult> {
  const sid = envFirst("TWILIO_ACCOUNT_SID");
  const token = envFirst("TWILIO_AUTH_TOKEN");
  const from = envFirst(
    "TWILIO_FROM_PHONE",
    "TWILIO_PHONE_NUMBER",
    "TWILIO_FROM_NUMBER"
  );

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString("base64");
    const params = new URLSearchParams({
      To: dest,
      From: from,
      Body: String(body || "").trim() || (attachmentUrls.length ? " " : ""),
    });
    for (const url of attachmentUrls) {
      params.append("MediaUrl", url);
    }
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    );
    const json = (await res.json()) as { sid?: string; message?: string };
    if (!res.ok) {
      console.error("[sms:twilio]", res.status, json);
      return {
        ok: false,
        mocked: false,
        provider: "twilio",
        providerMessageId: null,
        error: json.message || `Twilio ${res.status}`,
      };
    }
    console.log("[sms:twilio]", { to: dest, sid: json.sid });
    return {
      ok: true,
      mocked: false,
      provider: "twilio",
      providerMessageId: json.sid || null,
      attachmentUrls,
    };
  } catch (e) {
    console.error("[sms:twilio]", (e as Error).message);
    return {
      ok: false,
      mocked: false,
      provider: "twilio",
      providerMessageId: null,
      error: (e as Error).message,
    };
  }
}

async function sendViaGhl(
  dest: string,
  body: string,
  opts?: SmsSendOptions
): Promise<SmsSendResult> {
  try {
    const out = await sendGhlSms({
      phoneE164: dest,
      body,
      contactName: opts?.contactName,
      attachments: opts?.attachments,
      files: opts?.files,
    });
    console.log("[sms:ghl]", {
      to: dest,
      messageId: out.messageId,
      contactId: out.contactId,
      attachments: out.attachmentUrls.length,
    });
    return {
      ok: true,
      mocked: false,
      provider: "ghl",
      providerMessageId: out.messageId,
      deliveryStatus: out.deliveryStatus,
      attachmentUrls: out.attachmentUrls,
    };
  } catch (e) {
    console.error("[sms:ghl]", (e as Error).message);
    return {
      ok: false,
      mocked: false,
      provider: "ghl",
      providerMessageId: null,
      error: (e as Error).message,
    };
  }
}

/** Kill switch: RETENTION_SMS_ENABLED=false forces mock (no real SMS). */
export function isRetentionSmsEnabled(): boolean {
  const raw = (process.env.RETENTION_SMS_ENABLED || "true").toLowerCase().trim();
  return raw !== "0" && raw !== "false" && raw !== "off" && raw !== "no";
}

async function maybeLogOutbound(
  result: SmsSendResult,
  dest: string,
  body: string,
  opts?: SmsSendOptions
) {
  if (!result.ok || !opts?.driverId) return;
  try {
    const logBody = composeLoggedSmsBody(
      body,
      result.attachmentUrls || opts.attachments || []
    );
    await logDriverSms({
      driverId: opts.driverId,
      direction: "outbound",
      body: logBody || body || "(attachment)",
      phone: dest,
      provider: result.provider,
      providerMessageId: result.providerMessageId,
      source: opts.source || "manual",
      sentBy: opts.sentBy ?? null,
    });
  } catch (e) {
    console.error("[sms:log]", (e as Error).message);
  }
}

export async function sendSms(
  to: string,
  body: string,
  opts?: SmsSendOptions
): Promise<SmsSendResult> {
  const dest = normalizePhoneE164(to);
  const provider = resolveProvider();
  const text = String(body || "").trim();
  const hasMedia = Boolean(
    (opts?.files && opts.files.length) ||
      (opts?.attachments && opts.attachments.length)
  );

  if (!text && !hasMedia) {
    return {
      ok: false,
      mocked: false,
      provider,
      providerMessageId: null,
      error: "Message text or attachment is required",
    };
  }

  if (!isRetentionSmsEnabled()) {
    console.log("[sms:disabled]", {
      to: dest,
      body: text,
      hint: "RETENTION_SMS_ENABLED=false",
    });
    const result: SmsSendResult = {
      ok: true,
      mocked: true,
      provider: "mock",
      providerMessageId: `disabled-${Date.now()}`,
      attachmentUrls: opts?.attachments || [],
    };
    await maybeLogOutbound(result, dest, text, opts);
    return result;
  }

  if (provider === "mock") {
    console.log("[sms:mock]", {
      to: dest,
      body: text,
      files: opts?.files?.length || 0,
      providerHint: "ghl|twilio not configured",
    });
    const result: SmsSendResult = {
      ok: true,
      mocked: true,
      provider: "mock",
      providerMessageId: `mock-${Date.now()}`,
      attachmentUrls: opts?.attachments || [],
    };
    await maybeLogOutbound(result, dest, text, opts);
    return result;
  }

  if (!dest) {
    return {
      ok: false,
      mocked: false,
      provider,
      providerMessageId: null,
      error: "A valid driver phone number is required to send SMS.",
    };
  }

  if (
    opts?.driverId &&
    (await hasRecentAutomatedDriverSms({
      driverId: opts.driverId,
      body: text,
      source: opts.source,
    }))
  ) {
    console.log("[sms:dedupe] skip duplicate automated SMS", {
      driverId: opts.driverId,
      source: opts.source || "manual",
    });
    return {
      ok: true,
      mocked: true,
      provider,
      providerMessageId: null,
    };
  }

  if (provider === "twilio" && opts?.files?.length) {
    return {
      ok: false,
      mocked: false,
      provider: "twilio",
      providerMessageId: null,
      error:
        "File upload requires GHL. Attach public URLs or switch SMS provider to GHL.",
    };
  }

  const result = await withOutboundSendSlot(() =>
    provider === "ghl"
      ? sendViaGhl(dest, text, opts)
      : sendViaTwilio(dest, text, opts?.attachments || [])
  );
  await maybeLogOutbound(result, dest, text, opts);
  return result;
}
