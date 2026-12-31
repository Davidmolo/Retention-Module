import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { inventedNameErrors, validateNarrativeForPlan } from "./validator";

for (const profile of BENCHMARK_PROFILES) {
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const payload = buildSummaryPayload(survey);
  const summary = fallbackSummaryForPlan(plan, payload);

  const nameErrs = [
    ...inventedNameErrors("traitsSummary", summary.traitsSummary, plan.profilePattern),
    ...inventedNameErrors("jobBehaviorSummary", summary.jobBehaviorSummary, plan.profilePattern),
  ];
  assert.equal(nameErrs.length, 0, `${profile.id} fallback invented-name: ${nameErrs.join("; ")}`);

  const check = validateNarrativeForPlan(summary, plan, payload, survey, {
    lenientShort: true,
    lenientPage: true,
    skipStyleChecks: true,
  });
  assert.equal(
    check.ok,
    true,
    `${profile.id} fallback vs validator (V12 §1.5): ${check.errors.join("; ")}`,
  );
}

console.log("fallback plan validation (V12 §1.5 + V13 §3.4): ok");