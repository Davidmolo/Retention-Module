import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT, planUserPrompt } from "./promptPlan";
import { adverbOpeningError, behaviorInOpeningError, onlyStyleErrors } from "./styleChecks";
import { validateNarrativeForPlan } from "./validator";

const r10 = BENCHMARK_PROFILES.find((p) => p.id === "R10T2")!;
const survey = surveyResultFrom({
  profilePattern: r10.pattern,
  traitScores: r10.s1,
  jobScores: r10.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const plan = buildNarrativePlan(survey);
const prompt = planUserPrompt(plan, ["Analytical", "Incisive"]);

assert.match(
  prompt,
  /Page 3: in at least two paragraphs, include one short clause that shows the trait in a normal work situation \(a meeting, a deadline, a report, a handoff, or a customer conversation\)/,
);
assert.match(prompt, /Use the person's chosen words for that trait as the source of the detail/);
assert.match(prompt, /Never write "For example", "For instance", or "An example is"/);
assert.match(
  prompt,
  /Page 4: describe the adjustment as something the person does at work, in your own words, instead of repeating the plan's theme list/,
);
assert.match(prompt, /Chosen words: Analytical, Incisive/);

assert.match(PLAN_SYSTEM_PROMPT, /write "A highly outgoing manner", not "Highly outgoing manner"/);
assert.match(PLAN_SYSTEM_PROMPT, /Prefer "these adjustments remain fairly small"/);
assert.match(PLAN_SYSTEM_PROMPT, /Write Page 4 paragraphs with two sentences/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not write "shows up as working"/);

const validator = readFileSync(new URL("./validator.ts", import.meta.url), "utf8");
assert.doesNotMatch(validator, /For example|concrete work situation|missing example/i);

assert.equal(behaviorInOpeningError("Behavior in this setting calls for a considerably slower pace."), true);
assert.equal(adverbOpeningError("Behavior in this setting calls for a considerably slower pace."), false);
assert.equal(adverbOpeningError("Highly outgoing and persuasive manner lets them build rapport fast with others."), true);
assert.equal(behaviorInOpeningError("Behavior at work stays steady."), false);
assert.equal(adverbOpeningError("Behavior at work stays steady."), false);
assert.equal(adverbOpeningError("They feel the role requires a slower pace than they naturally prefer."), false);
assert.equal(adverbOpeningError("Detail work stays careful from start to finish on each report."), false);

const payload = buildSummaryPayload(survey);
const fallback = fallbackSummaryForPlan(plan, payload);
const jobId = plan.jobBehaviorSummary[0]?.id ?? "pace";
const behaviorIn = {
  traitsSummary: fallback.traitsSummary,
  jobBehaviorSummary: fallback.jobBehaviorSummary.map((text, i) =>
    i === 0
      ? "Behavior in this setting calls for a considerably slower and steadier pace than they naturally enjoy."
      : text,
  ),
};
const behaviorCheck = validateNarrativeForPlan(behaviorIn, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
});
assert.ok(
  behaviorCheck.errors.some((e) => e.includes(`jobBehaviorSummary[${jobId}] "Behavior in" opening`)),
  behaviorCheck.errors.join("; "),
);
assert.equal(
  behaviorCheck.errors.some((e) => e.includes("Adverb opening") && e.includes(`[${jobId}]`)),
  false,
  behaviorCheck.errors.join("; "),
);

const socialIdx = plan.traitsSummary.findIndex((p) => p.id === "social");
assert.ok(socialIdx >= 0);
const highly = {
  traitsSummary: fallback.traitsSummary.map((text, i) =>
    i === socialIdx ? "Highly outgoing and persuasive manner lets them build rapport fast with others." : text,
  ),
  jobBehaviorSummary: fallback.jobBehaviorSummary,
};
const highlyCheck = validateNarrativeForPlan(highly, plan, payload, survey, {
  lenientShort: true,
  lenientPage: true,
});
assert.ok(
  highlyCheck.errors.some((e) => e.includes("traitsSummary[social] Adverb opening")),
  highlyCheck.errors.join("; "),
);
assert.equal(onlyStyleErrors(highlyCheck.errors.filter((e) => e.includes("Adverb opening"))), true);

console.log("narrativePlan V27: ok");
