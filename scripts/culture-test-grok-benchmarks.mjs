/**
 * Mantas §7.2–7.3 — six benchmarks in parallel (default 2 rounds = 12 Grok runs).
 * Validates source=grok, plan table, validator, no scoring jargon.
 * Skips with exit 0 when XAI_API_KEY is missing (local/CI without secrets).
 */
import nextEnv from "@next/env";
import { BENCHMARK_PROFILES } from "../lib/culture/wordSummary/benchmarkProfiles.ts";
import { buildWordDrivenNarrativeWithMeta } from "../lib/culture/wordSummary/generate.ts";
import { enqueueNarrativeJob } from "../lib/culture/wordSummary/narrativeQueue.ts";
import { buildNarrativePlan } from "../lib/culture/wordSummary/narrativePlan.ts";
import { surveyResultFrom, buildSummaryPayload } from "../lib/culture/wordSummary/payload.ts";
import { planMatchesTable } from "../lib/culture/wordSummary/planDescriptors.ts";
import { validateNarrativeForPlan } from "../lib/culture/wordSummary/validator.ts";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.XAI_API_KEY?.trim()) {
  console.log("SKIP: no XAI_API_KEY (§7.2 not run)");
  process.exit(0);
}

const rounds = Math.max(1, Number(process.env.GROK_BENCHMARK_ROUNDS) || 2);
let fail = 0;

for (let round = 1; round <= rounds; round++) {
  const results = await Promise.all(
    BENCHMARK_PROFILES.map((p) =>
      enqueueNarrativeJob(() =>
        buildWordDrivenNarrativeWithMeta({
          profilePattern: p.pattern,
          traitScores: p.s1,
          jobScores: p.s2,
          section1WordIds: [],
          section2WordIds: [],
        }),
      ),
    ),
  );
  for (let i = 0; i < results.length; i++) {
    const p = BENCHMARK_PROFILES[i];
    const r = results[i];
    const survey = surveyResultFrom({
      profilePattern: p.pattern,
      traitScores: p.s1,
      jobScores: p.s2,
      section1WordIds: [],
      section2WordIds: [],
    });
    if (r.source !== "grok") {
      fail += 1;
      console.error(`FAIL round ${round} ${p.id} source=${r.source} reason=${r.fallbackReason}`);
      continue;
    }
    const plan = buildNarrativePlan(survey);
    const payload = buildSummaryPayload(survey);
    const table = planMatchesTable(survey, p.page3, p.page4);
    const check = validateNarrativeForPlan(r.summary, plan, payload, survey);
    if (!table.ok) {
      fail += 1;
      console.error(`FAIL round ${round} ${p.id} plan table`, table);
    }
    if (!check.ok) {
      fail += 1;
      console.error(`FAIL round ${round} ${p.id} validator`, check.errors.slice(0, 5));
    }
    if (table.ok && check.ok) console.log(`ok round ${round} ${p.id} grok + validator`);
  }
}

process.exit(fail > 0 ? 1 : 0);