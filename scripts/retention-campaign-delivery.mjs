// Poll GHL for campaign SMS delivery and update received (delivered) counts.
//   pnpm retention:campaign-delivery
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

const { refreshCampaignDeliveryStats } = await import(
  '../lib/driverComms/campaignDelivery.ts'
);

const startedAt = new Date().toISOString();
try {
  const out = await refreshCampaignDeliveryStats({ limit: 200, lookbackDays: 14 });
  console.log(
    `[${startedAt}] campaign-delivery polled=${out.polled} updated=${out.updated} campaigns=${out.campaigns}`
  );
  process.exit(0);
} catch (err) {
  console.error(`[${startedAt}] retention:campaign-delivery failed:`, err.message);
  process.exit(1);
}