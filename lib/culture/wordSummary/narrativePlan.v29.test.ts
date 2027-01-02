import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { mergeAttemptLog } from "./narrativeAttemptLog";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT, planLockedRetryPrompt } from "./promptPlan";
import { onlySoftRetryErrors } from "./styleChecks";
import { validateNarrativeForPlan } from "./validator";

assert.match(PLAN_SYSTEM_PROMPT, /Never start a paragraph with "Behavior in"/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Never start a paragraph with an adverb ending in "-ly", such as "Highly", "Strongly", "Naturally", or "Generally"/,
);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Start every paragraph with the person \("They", "This person", "Their"\) or with a situation \("When", "During", "In"\)/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Never write a paragraph under 22 words/);
assert.match(PLAN_SYSTEM_PROMPT, /write "A somewhat reserved manner", not "Somewhat reserved manner"/);
assert.match(PLAN_SYSTEM_PROMPT, /Put a comma before "which" when it adds a comment about the whole clause/);
assert.match(PLAN_SYSTEM_PROMPT, /Make the person or the role the subject of a Page 4 sentence/);
assert.match(PLAN_SYSTEM_PROMPT, /Include at least two work situations on Page 3 of every report/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Do not end a sentence with "during a handoff", "during a deadline", or "in a meeting" unless the sentence also says what they do there/,
);
assert.match(PLAN_SYSTEM_PROMPT, /If the plan says "considerably", write "considerably", "much", or "far"/);
assert.match(PLAN_SYSTEM_PROMPT, /If the plan says "somewhat", write "somewhat" or "a little"/);

const r11 = BENCHMARK_PROFILES.find((p) => p.id === "R11T2")!;
const survey = surveyResultFrom({
  profilePattern: r11.pattern,
  traitScores: r11.s1,
  jobScores: r11.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const plan = buildNarrativePlan(survey);
assert.ok(
  [...plan.traitsSummary, ...plan.jobBehaviorSummary].every((p) => p.openingStyle !== "behavior"),
  "V29 no openingStyle behavior",
);
for (const profile of BENCHMARK_PROFILES) {
  const s = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const p = buildNarrativePlan(s);
  assert.ok(
    [...p.traitsSummary, ...p.jobBehaviorSummary].every((x) => x.openingStyle !== "behavior"),
    `${profile.id} openingStyle behavior`,
  );
}

const payload = buildSummaryPayload(survey);
const fallback = fallbackSummaryForPlan(plan, payload);
assert.match(
  planLockedRetryPrompt(plan, fallback, ["traitsSummary[social] Adverb opening"]),
  /When you rewrite a paragraph, keep any work situation that shows what the person does there/,
);

const short = {
  traitsSummary: fallback.traitsSummary.map((text, i) =>
    i === 0 ? "They stay practical and grounded. They prefer proven methods." : text,
  ),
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

const log = mergeAttemptLog(
  mergeAttemptLog(mergeAttemptLog([], { attempt: 1, validationOk: false }), { attempt: 2, validationOk: false }),
  { attempt: 3, validationOk: true },
);
assert.deepEqual(
  log.map((e) => e.attempt),
  [1, 2, 3],
);
assert.deepEqual(
  mergeAttemptLog(log, { attempt: 3, validationOk: true, retries: [] }).map((e) => e.attempt),
  [1, 2, 3],
);

console.log("narrativePlan V29: ok");
