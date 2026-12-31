// Send campaigns whose scheduled time has passed.
//   pnpm campaigns:send-due
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd());

const { sendDueCampaigns } = await import('../lib/driverComms/campaigns.ts');
const { withOutboundMessagingLock } = await import('./outbound-lock.mjs');

const startedAt = new Date().toISOString();
try {
  const out = await withOutboundMessagingLock('campaigns:send-due', () =>
    sendDueCampaigns()
  );
  console.log(`[${startedAt}] campaigns:send-due sent=${out.sent}`);
  process.exit(0);
} catch (err) {
  console.error(`[${startedAt}] campaigns:send-due failed:`, err.message);
  process.exit(1);
}
