/** Cluster-wide lock for cron scripts that send SMS or email. */
export async function withOutboundMessagingLock(label, fn) {
  const { withOutboundMessagingLock: lock } = await import(
    '../lib/cron/mysqlJobLock.ts'
  );
  const out = await lock(label, fn);
  if (!out.ran) {
    console.log(`[${label}] skipped — outbound messaging job lock held`);
    process.exit(0);
  }
  return out.result;
}