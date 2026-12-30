import assert from "node:assert/strict";
import { themeReversalErrors } from "./planThemeValidation";
import { validatePlanParagraphs } from "./validator";
import type { NarrativePlan } from "./narrativePlan";
import { buildSummaryPayload } from "./payload";
import { surveyResultFrom } from "./payload";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";

const bad =
  "They also sense they must handle uncertainty without discomfort and pay attention to others' perceptions of them.";
const badErrs = themeReversalErrors(bad, ["can feel unsettled when things are unclear"]);
assert.ok(badErrs.length > 0, "V17 R11T2 bad logic must fail theme check");

const good =
  "They feel the role calls for considerably more emotion and sensitivity, including feeling unsettled when things are unclear and caring how others see them.";
const goodErrs = themeReversalErrors(good, ["can feel unsettled when things are unclear"]);
assert.equal(goodErrs.length, 0, "unsettled theme kept correctly must pass");

const profile = BENCHMARK_PROFILES.find((p) => p.id === "R11T2")!;
const survey = surveyResultFrom({
  profilePattern: profile.pattern,
  traitScores: profile.s1,
  jobScores: profile.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const payload = buildSummaryPayload(survey);
const plan: NarrativePlan = {
  profilePattern: profile.pattern,
  traitsSummary: [],
  jobBehaviorSummary: [
    {
      id: "logic",
      meaning: "test",
      themes: ["can feel unsettled when things are unclear", "cares how others see them"],
    },
  ],
  sparseWords: false,
};
const results = validatePlanParagraphs(
  { traitsSummary: [], jobBehaviorSummary: [bad] },
  plan,
  payload,
  survey,
);
const logicFail = results.find((r) => r.id === "logic");
assert.ok(logicFail?.errors.some((e) => e.includes("Theme reversed")), "validator rejects negated unsettled");

console.log("planThemeValidation V17: ok");