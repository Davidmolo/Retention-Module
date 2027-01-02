import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { limitedFlexibilityEnergyError, onlySoftRetryErrors } from "./styleChecks";
import { validateNarrativeForPlan } from "./validator";

assert.match(
  PLAN_SYSTEM_PROMPT,
  /For the Energy paragraph on Page 3, always say how the person handles being asked to adjust their style for a while/,
);
assert.match(PLAN_SYSTEM_PROMPT, /If the plan says limited flexibility, say that long adjustments tire them/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not describe a steady workload as if it were the trait/);
assert.match(PLAN_SYSTEM_PROMPT, /Write each paragraph with 24 to 40 words and at least two sentences/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not start a sentence with "A situation that fits is when"/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Prefer an active sentence with the person or the role as the subject: "They feel the role requires a considerably slower pace", not "A considerably slower pace is required"/,
);
assert.match(PLAN_SYSTEM_PROMPT, /When you mention a work situation, show what the person does there/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Do not just add "during a meeting", "in meetings", or "during a deadline" to the end of a sentence/,
);

const validator = readFileSync(new URL("./validator.ts", import.meta.url), "utf8");
assert.match(validator, /const minWords = opts\?\.lenientShort \? 8 : 12/);
assert.match(validator, /needs at least 18 words and two sentences/);

const missing =
  "When the workload stays steady they manage well without extra strain. They perform best when the job matches their usual way of working.";
const kept =
  "When the workload or pace shifts for a while, they have limited flexibility and tire if the adjustment lasts long.";
assert.equal(limitedFlexibilityEnergyError(missing, "Limited flexibility, stays close to their natural style."), true);
assert.equal(limitedFlexibilityEnergyError(kept, "Limited flexibility, stays close to their natural style."), false);
assert.equal(limitedFlexibilityEnergyError(missing, "Strong stamina, can adapt and keep up that adjustment for long periods."), false);

const r7 = BENCHMARK_PROFILES.find((p) => p.id === "R7T2")!;
const survey = surveyResultFrom({
  profilePattern: r7.pattern,
  traitScores: r7.s1,
  jobScores: r7.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const plan = buildNarrativePlan(survey);
const energy = plan.traitsSummary.find((p) => p.id === "energy");
assert.ok(energy && /limited flexibility/i.test(energy.meaning), energy?.meaning);
const payload = buildSummaryPayload(survey);
const fallback = fallbackSummaryForPlan(plan, payload);
const energyIdx = plan.traitsSummary.findIndex((p) => p.id === "energy");
assert.match(fallback.traitsSummary[energyIdx] ?? "", /adjust|tire/i);

const dropped = {
  traitsSummary: fallback.traitsSummary.map((text, i) => (i === energyIdx ? missing : text)),
  jobBehaviorSummary: fallback.jobBehaviorSummary,
};
const droppedCheck = validateNarrativeForPlan(dropped, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.ok(
  droppedCheck.errors.some((e) => e.includes("traitsSummary[energy] limited flexibility meaning is missing")),
  droppedCheck.errors.join("; "),
);
assert.equal(onlySoftRetryErrors(droppedCheck.errors.filter((e) => e.includes("limited flexibility meaning"))), true);

const restored = {
  traitsSummary: fallback.traitsSummary.map((text, i) => (i === energyIdx ? kept : text)),
  jobBehaviorSummary: fallback.jobBehaviorSummary,
};
const restoredCheck = validateNarrativeForPlan(restored, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.equal(
  restoredCheck.errors.filter((e) => e.includes("limited flexibility meaning")).length,
  0,
  restoredCheck.errors.join("; "),
);

console.log("narrativePlan V28: ok");
