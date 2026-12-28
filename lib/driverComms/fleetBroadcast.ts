import { withOutboundMessagingLock } from "@/lib/cron/mysqlJobLock";
import { getGpAdapter } from "@/lib/adapters/gp";
import type { SmsMediaUpload } from "@/lib/retention/sms";
import { sendSms } from "@/lib/retention/sms";
import { retentionStore } from "@/lib/retention/store";
import { isRetentionExcludedDriverId } from "@/lib/retention/rosterExclusions";

export type FleetBroadcastJob = {
  text: string;
  files: SmsMediaUpload[];
  driverIds: string[] | null;
  sentBy: string;
};

export type FleetBroadcastResult = {
  totalTargets: number;
  sent: number;
  skipped: number;
  failed: number;
  errors: { driverId: string; name: string; error: string }[];
};

export async function listBroadcastTargets(driverIds: string[] | null) {
  const all = await getGpAdapter().listDrivers({ includeInactive: false });
  const idFilter = driverIds ? new Set(driverIds) : null;
  return all.filter((d) => {
    if (isRetentionExcludedDriverId(d.id)) return false;
    if (idFilter && !idFilter.has(String(d.id))) return false;
    return Boolean(d.phone?.trim());
  });
}

/** Sends sequentially; safe to run after HTTP response (avoids nginx 120s timeout). */
export async function runFleetBroadcast(job: FleetBroadcastJob): Promise<FleetBroadcastResult> {
  const locked = await withOutboundMessagingLock("fleet:broadcast", async () =>
    deliverFleetBroadcast(job)
  );
  if (locked.ran) return locked.result;
  return {
    totalTargets: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [{ driverId: "", name: "", error: "Another outbound job is running" }],
  };
}

async function deliverFleetBroadcast(
  job: FleetBroadcastJob
): Promise<FleetBroadcastResult> {
  const targets = await listBroadcastTargets(job.driverIds);
  let sent = 0;
  let skipped = 0;
  let failed = 0;
  const errors: FleetBroadcastResult["errors"] = [];
  let sharedAttachmentUrls: string[] | null = null;

  for (const driver of targets) {
    if (await retentionStore.isOptedOut(driver.phone)) {
      skipped += 1;
      continue;
    }

    const useFiles =
      job.files.length > 0 && sharedAttachmentUrls === null ? job.files : undefined;
    const useUrls =
      sharedAttachmentUrls && sharedAttachmentUrls.length ? sharedAttachmentUrls : undefined;

    const sms = await sendSms(driver.phone, job.text, {
      contactName: driver.name,
      driverId: driver.id,
      source: "broadcast",
      sentBy: job.sentBy,
      files: useFiles,
      attachments: useUrls,
    });
    if (sms.ok) {
      sent += 1;
      if (
        job.files.length > 0 &&
        sharedAttachmentUrls === null &&
        sms.attachmentUrls?.length
      ) {
        sharedAttachmentUrls = sms.attachmentUrls;
      }
    } else {
      failed += 1;
      errors.push({
        driverId: String(driver.id),
        name: driver.name,
        error: sms.error || "send failed",
      });
    }
  }

  return {
    totalTargets: targets.length,
    sent,
    skipped,
    failed,
    errors: errors.slice(0, 25),
  };
}