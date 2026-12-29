/**
 * Requeue stalled culture narratives (Mantas V11 §2.8). Run from cron every few minutes.
 */
import nextEnv from "@next/env";
import { recoverStalledCultureNarratives } from "../lib/culture/wordSummary/narrativeRecovery.ts";

nextEnv.loadEnvConfig(process.cwd());
const n = await recoverStalledCultureNarratives();
console.log(`culture narrative recovery: ${n} session(s) handled`);