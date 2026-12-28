/**
 * Daily Detention emails (7 AM ET / 6 AM Chicago via detention-reminders.sh):
 *   1) Dispatchers + Mantas — T-2 compliance digests. Art is not copied.
 *   2) Dispatchers + accounting — follow-up digests. Art is not copied.
 *   3) AR — T-2 follow-up compliance (ar@).
 *   4) Art — combined weekly report, Monday only.
 *   5) David — weekly detention summary, Wednesday only.
 *   6) Accounting + David + Art — weekly compliance fines, Wednesday only.
 *   7) Accounting — monthly compliance, 1st of month.
 *   8) Dispatchers — unanswered fines rollup, Monday only.
 *   Intake (*/5) and compliance scan (*/15) run in separate cron pipelines.
 *   pnpm detention:reminders
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const {
  runDetentionComplianceDigests,
  runDetentionWeeklySummary,
  runDetentionCustomerBilledWeekly,
  runDispatcherComplianceMonthly,
  runDispatcherComplianceWeekly,
  runDispatcherUnansweredWeekly,
} = await import("../lib/detention/reminders.ts");
const { runDetentionFollowUpDigests } = await import(
  "../lib/detention/followUpDigests.ts"
);
const { withOutboundMessagingLock } = await import("./outbound-lock.mjs");

const result = await withOutboundMessagingLock(
  "detention:reminders",
  async () => {
    const compliance = await runDetentionComplianceDigests();
    console.log("[compliance]", JSON.stringify(compliance, null, 2));

    const followUps = await runDetentionFollowUpDigests();
    console.log("[followUps]", JSON.stringify(followUps, null, 2));

    const weekly = await runDetentionWeeklySummary();
    console.log("[weekly]", JSON.stringify(weekly, null, 2));

    const customers = await runDetentionCustomerBilledWeekly();
    console.log("[customers]", JSON.stringify(customers, null, 2));

    const weeklyCompliance = await runDispatcherComplianceWeekly();
    console.log("[weekly-compliance]", JSON.stringify(weeklyCompliance, null, 2));

    const monthlyCompliance = await runDispatcherComplianceMonthly();
    console.log("[monthly-compliance]", JSON.stringify(monthlyCompliance, null, 2));

    const dispatcherUnanswered = await runDispatcherUnansweredWeekly();
    console.log(
      "[dispatcher-unanswered]",
      JSON.stringify(dispatcherUnanswered, null, 2)
    );

    return {
      ok:
        compliance.ok &&
        followUps.ok &&
        weekly.ok &&
        customers.ok &&
        weeklyCompliance.ok &&
        monthlyCompliance.ok &&
        dispatcherUnanswered.ok,
    };
  }
);

process.exit(result.ok ? 0 : 1);