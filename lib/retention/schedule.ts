/**
 * Regular survey cadence (additive to birthday/anniversary/holiday occasions).
 * New drivers (<3 months) — company and owner-operator: every 14 days
 * Established (≥3 months) — company and owner-operator: every 30 days
 *
 * While a survey link is still open (sent/reminded/pending), cadence never mints a
 * new link — reminders / manual Send reuse the same URL until submit or expiry.
 * Sends are staggered so eligible drivers are not messaged all at once.
 */
import type { RowDataPacket } from "mysql2";
import { getGpAdapter } from "@/lib/adapters/gp";
import { getPool } from "@/lib/db";
import {
  DEFAULT_SEND_STAGGER_MS,
  MAX_SURVEY_REMINDERS,
  POST_RETURN_SURVEY_GRACE_DAYS,
  SURVEY_REMINDER_AFTER_DAYS,
} from "./constants";
import { isSurveyEligible, surveyFrequencyLabel } from "./rules";
import { isRetentionExcludedDriverId } from "./rosterExclusions";
import {
  releaseCronSendClaim,
  tryClaimCronSend,
} from "@/lib/cron/cronSendDedup";
import { todayIsoDate } from "./occasions";
import { retentionStore } from "./store";
import { resendSurveyOccurrence, sendSurvey } from "./service";

const MS_DAY = 86_400_000;

/** Vacation return etc. — treat like new driver for POST_RETURN_SURVEY_GRACE_DAYS. */
async function inPostReturnGrace(driverId: string): Promise<boolean> {
  try {
    const pool = getPool();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT reactivated_at FROM drivers WHERE id = ? LIMIT 1`,
      [driverId]
    );
    const at = rows[0]?.reactivated_at;
    if (!at) return false;
    const ms = new Date(at).getTime();
    if (!Number.isFinite(ms)) return false;
    return Date.now() - ms < POST_RETURN_SURVEY_GRACE_DAYS * MS_DAY;
  } catch {
    return false;
  }
}

function cadenceDays(label: ReturnType<typeof surveyFrequencyLabel>): number {
  return label === "every_2_weeks" ? 14 : 30;
}

function staggerMs(): number {
  const raw = Number(process.env.RETENTION_SEND_STAGGER_MS);
  if (Number.isFinite(raw) && raw >= 0) return raw;
  return DEFAULT_SEND_STAGGER_MS;
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Calendar days, so the morning job still sends if it starts before the exact hour. */
function reminderWaitElapsed(lastTouch: number, now: number, afterDays: number) {
  if (!lastTouch) return false;
  const lastDay = Math.floor(lastTouch / MS_DAY);
  const today = Math.floor(now / MS_DAY);
  return today - lastDay >= afterDays;
}

export type ScheduleResult = {
  driverId: string;
  name: string;
  action: "sent" | "skipped" | "resent";
  reason?: string;
  surveyUrl?: string;
};

export async function runScheduledSurveys(): Promise<{
  sent: number;
  skipped: number;
  results: ScheduleResult[];
}> {
  const drivers = await getGpAdapter().listDrivers({ includeInactive: false });
  const results: ScheduleResult[] = [];
  let sent = 0;
  let skipped = 0;
  const now = Date.now();
  const gap = staggerMs();
  let firstSend = true;

  for (const driver of drivers) {
    if (!isSurveyEligible(driver)) {
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: "skipped",
        reason: "not_eligible",
      });
      skipped += 1;
      continue;
    }

    if (await inPostReturnGrace(driver.id)) {
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: "skipped",
        reason: `post_return_grace_${POST_RETURN_SURVEY_GRACE_DAYS}d`,
      });
      skipped += 1;
      continue;
    }

    const occurrences = await retentionStore.listSurveyOccurrences(driver.id);
    const open = occurrences.find(
      (o) =>
        (o.surveyKind || "regular") === "regular" &&
        ["pending", "sent", "reminded"].includes(o.responseState)
    );
    // Open link still live — cadence does not create another; reminders handle resends.
    if (open) {
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: "skipped",
        reason: "open_survey",
      });
      skipped += 1;
      continue;
    }

    const last = occurrences
      .filter(
        (o) =>
          (o.surveyKind || "regular") === "regular" && (o.sentAt || o.completedAt)
      )
      .sort((a, b) => {
        const ta = new Date(a.completedAt || a.sentAt || a.createdAt).getTime();
        const tb = new Date(b.completedAt || b.sentAt || b.createdAt).getTime();
        return tb - ta;
      })[0];

    const days = cadenceDays(surveyFrequencyLabel(driver));
    if (last) {
      const lastAt = new Date(
        last.completedAt || last.sentAt || last.createdAt
      ).getTime();
      if (now - lastAt < days * MS_DAY) {
        results.push({
          driverId: driver.id,
          name: driver.name,
          action: "skipped",
          reason: `within_${days}d`,
        });
        skipped += 1;
        continue;
      }
    }

    const cadenceClaim = `retention:cadence:${driver.id}:${todayIsoDate()}`;
    if (!(await tryClaimCronSend(cadenceClaim))) {
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: "skipped",
        reason: "already_sent_today",
      });
      skipped += 1;
      continue;
    }

    if (!firstSend && gap > 0) {
      await sleep(gap);
    }

    try {
      const out = await sendSurvey(driver.id, "system");
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: out.resent ? "resent" : "sent",
        surveyUrl: out.surveyUrl,
      });
      sent += 1;
      firstSend = false;
    } catch (e) {
      await releaseCronSendClaim(cadenceClaim);
      results.push({
        driverId: driver.id,
        name: driver.name,
        action: "skipped",
        reason: (e as Error).message,
      });
      skipped += 1;
    }
  }

  return { sent, skipped, results };
}

/** Remind unanswered surveys; after max reminders + wait, mark non_response.
 * Never reminds drivers who already submitted (completed) that survey. */
export async function runSurveyReminders(opts?: {
  reminderAfterDays?: number;
  maxReminders?: number;
}): Promise<{ reminded: number; closed: number; skipped: number }> {
  const { sendDueCampaigns } = await import("@/lib/driverComms/campaigns");
  try {
    await sendDueCampaigns();
  } catch (error) {
    console.error("[campaigns] due send", (error as Error).message);
  }
  const afterDays = opts?.reminderAfterDays ?? SURVEY_REMINDER_AFTER_DAYS;
  const maxReminders = opts?.maxReminders ?? MAX_SURVEY_REMINDERS;
  const all = await retentionStore.listSurveyOccurrences();
  let reminded = 0;
  let closed = 0;
  let skipped = 0;
  const now = Date.now();
  const gap = staggerMs();
  let firstTouch = true;

  for (const occ of all) {
    // Already submitted or closed — never send automatic reminders.
    if (
      occ.responseState === "completed" ||
      occ.responseState === "non_response"
    ) {
      skipped += 1;
      continue;
    }

    if (!["sent", "reminded", "pending"].includes(occ.responseState)) {
      skipped += 1;
      continue;
    }

    // Self-heal: response exists but occurrence was left open → mark completed, no SMS.
    const existing = await retentionStore.findResponseByOccurrenceId(occ.id);
    if (existing) {
      await retentionStore.updateSurveyOccurrence(occ.id, {
        responseState: "completed",
        completedAt: existing.submittedAt || new Date().toISOString(),
      });
      skipped += 1;
      continue;
    }

    // Pending with no send yet — nothing to remind.
    if (occ.responseState === "pending" && !occ.sentAt) {
      skipped += 1;
      continue;
    }

    const lastTouch = new Date(
      occ.updatedAt || occ.sentAt || occ.createdAt
    ).getTime();

    // After max reminders: wait another reminder window, then close so cadence can continue.
    if (occ.reminderCount >= maxReminders) {
      if (!reminderWaitElapsed(lastTouch, now, afterDays)) {
        skipped += 1;
        continue;
      }
      await retentionStore.updateSurveyOccurrence(occ.id, {
        responseState: "non_response",
      });
      await flagDriverIgnoredSurveys(occ.driverId);
      closed += 1;
      continue;
    }

    if (!reminderWaitElapsed(lastTouch, now, afterDays)) {
      skipped += 1;
      continue;
    }

    if (!firstTouch && gap > 0) {
      await sleep(gap);
    }

    // Don't remind (or leave open) surveys for drivers who left / were removed.
    try {
      const driver = await getGpAdapter().getDriver(String(occ.driverId));
      if (
        !driver ||
        driver.status !== "active" ||
        isRetentionExcludedDriverId(occ.driverId)
      ) {
        await retentionStore.updateSurveyOccurrence(occ.id, {
          responseState: "non_response",
        });
        closed += 1;
        continue;
      }
    } catch {
      skipped += 1;
      continue;
    }

    const reminderClaim = `retention:reminder:${occ.id}:r${(occ.reminderCount || 0) + 1}`;
    if (!(await tryClaimCronSend(reminderClaim))) {
      skipped += 1;
      continue;
    }

    try {
      await resendSurveyOccurrence(occ, { reminderCopy: true });
      reminded += 1;
      firstTouch = false;
    } catch {
      await releaseCronSendClaim(reminderClaim);
      skipped += 1;
    }
  }

  const ignoredDrivers = new Set(
    all
      .filter((o) => o.responseState === "non_response")
      .map((o) => o.driverId)
  );
  for (const driverId of ignoredDrivers) {
    await flagDriverIgnoredSurveys(driverId);
  }

  if (reminded > 0 || closed > 0 || ignoredDrivers.size > 0) {
    const { CACHE_KEYS, cacheDel } = await import("@/lib/cache");
    await cacheDel([CACHE_KEYS.retentionOverview]);
  }

  return { reminded, closed, skipped };
}

const IGNORED_SURVEY_NOTE =
  "Status changed to At Risk because the two latest surveys were completely ignored, including follow-ups.";

/** Latest two sent surveys are both closed as ignored → At Risk plus one note. */
export async function flagDriverIgnoredSurveys(driverId: string) {
  const occurrences = await retentionStore.listSurveyOccurrences(driverId);
  const sent = occurrences
    .filter(
      (o) => (o.surveyKind || "regular") === "regular" && Boolean(o.sentAt)
    )
    .sort(
      (a, b) =>
        new Date(b.sentAt || b.createdAt).getTime() -
        new Date(a.sentAt || a.createdAt).getTime()
    );
  const latest = sent.slice(0, 2);
  if (
    latest.length < 2 ||
    !latest.every((o) => o.responseState === "non_response")
  ) {
    return;
  }
  const retentionCase = await retentionStore.upsertRetentionCase(driverId, {
    atRisk: true,
    status: "Open",
  });
  const notes = await retentionStore.listInternalNotes(driverId);
  if (notes.some((note) => note.text === IGNORED_SURVEY_NOTE)) return;
  await retentionStore.addInternalNote({
    driverId,
    caseId: retentionCase.id,
    author: "System",
    text: IGNORED_SURVEY_NOTE,
  });
}
