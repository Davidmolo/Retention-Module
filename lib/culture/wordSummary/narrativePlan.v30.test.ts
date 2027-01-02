import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { mergeAttemptLog } from "./narrativeAttemptLog";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT, planLockedRetryPrompt } from "./promptPlan";
import { onlySoftRetryErrors } from "./styleChecks";
import { validateNarrativeForPlan } from "./validator";

assert.match(PLAN_SYSTEM_PROMPT, /Write each paragraph with 24 to 40 words and at least two sentences/);
assert.match(PLAN_SYSTEM_PROMPT, /Put a comma between two adjectives that describe the same noun: "slower, steadier pace"/);

const r7 = BENCHMARK_PROFILES.find((p) => p.id === "R7T2")!;
const survey = surveyResultFrom({
  profilePattern: r7.pattern,
  traitScores: r7.s1,
  jobScores: r7.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const plan = buildNarrativePlan(survey);
const payload = buildSummaryPayload(survey);
const fallback = fallbackSummaryForPlan(plan, payload);

assert.match(
  planLockedRetryPrompt(plan, fallback, ["traitsSummary[ingenuity] needs at least 18 words and two sentences."]),
  /Keep the meaning and any work situation from the paragraph you are rewriting. Make it longer by adding detail about what the person does, not by removing detail/,
);

const twenty =
  "Their approach stays practical and grounded in proven methods. They focus on improving what already works today.";
assert.equal(twenty.trim().split(/\s+/).length, 17);
const ok20 =
  "Their approach stays practical and grounded in proven methods. They focus on improving what already works rather than seeking novelty.";
assert.ok(ok20.trim().split(/\s+/).length >= 20 && ok20.trim().split(/\s+/).length <= 21);

const short = {
  traitsSummary: fallback.traitsSummary.map((text, i) => (i === 0 ? twenty : text)),
  jobBehaviorSummary: fallback.jobBehaviorSummary,
};
const shortCheck = validateNarrativeForPlan(short, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
});
assert.ok(
  shortCheck.errors.some((e) => e.includes("needs at least 18 words and two sentences")),
  shortCheck.errors.join("; "),
);
assert.equal(onlySoftRetryErrors(shortCheck.errors.filter((e) => e.includes("at least 18 words"))), true);

const fine = {
  traitsSummary: fallback.traitsSummary.map((text, i) => (i === 0 ? ok20 : text)),
  jobBehaviorSummary: fallback.jobBehaviorSummary,
};
const fineCheck = validateNarrativeForPlan(fine, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
});
assert.equal(
  fineCheck.errors.filter((e) => e.includes("at least 18 words")).length,
  0,
  fineCheck.errors.join("; "),
);

const validator = readFileSync(new URL("./validator.ts", import.meta.url), "utf8");
assert.match(validator, /const minWords = opts\?\.lenientShort \? 8 : 12/);
assert.doesNotMatch(validator, /needs at least 22 words/);

const merged = mergeAttemptLog(
  [{ attempt: 2, validationOk: false, errors: ["needs at least 18 words and two sentences."] }],
  { attempt: 2, validationOk: false, accepted: true, checksPassed: ["digits"] },
);
assert.equal(merged[0]?.validationOk, false);
assert.equal(merged[0]?.accepted, true);
assert.ok((merged[0]?.errors ?? []).length > 0);

console.log("narrativePlan V30: ok");
