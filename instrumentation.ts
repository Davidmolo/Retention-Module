const DUE_CAMPAIGN_MS = 60_000;

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production") return;

  const { sendDueCampaigns } = await import("@/lib/driverComms/campaigns");
  const { withOutboundMessagingLock } = await import("@/lib/cron/mysqlJobLock");
  const tick = () => {
    void withOutboundMessagingLock("campaigns:due", () => sendDueCampaigns()).catch(
      (error) => {
        console.error("[campaigns] due send", (error as Error).message);
      }
    );
  };
  tick();
  setInterval(tick, DUE_CAMPAIGN_MS);
}
