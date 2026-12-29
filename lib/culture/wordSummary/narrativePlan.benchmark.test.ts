import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { planMatchesTable } from "./planDescriptors";
import { buildNarrativePlan } from "./narrativePlan";
import { surveyResultFrom } from "./payload";

for (const profile of BENCHMARK_PROFILES) {
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const match = planMatchesTable(survey, profile.page3, profile.page4);
  assert.equal(match.ok, true, `${profile.id} page3=${JSON.stringify(match.page3)} page4=${JSON.stringify(match.page4)}`);
  const plan = buildNarrativePlan(survey);
  assert.equal(plan.traitsSummary.length, 8);
  assert.deepEqual(
    plan.traitsSummary.slice(0, 4).map((p) => p.id),
    ["autonomy", "pace", "social", "detail"],
  );
  assert.equal(plan.traitsSummary.at(-1)?.id, "overall");
}

/** Edge: flat A–D profile (balanced bands). */
const flatish = surveyResultFrom({
  profilePattern: "Chameleon",
  traitScores: { A: 3, B: 3, C: 3, D: 3, L: 5, I: 5, EU: 30 },
  jobScores: { A: 3, B: 3, C: 4, D: 3, L: 5, I: 5, EU: 30 },
  section1WordIds: [],
  section2WordIds: [],
});
const flatPlan2 = buildNarrativePlan(flatish);
assert.ok(flatPlan2.traitsSummary.every((p) => p.id !== "overall" || p.meaning));

/** Edge: no Page 4 shifts — single fit paragraph. */
const flat = surveyResultFrom({
  profilePattern: "Chameleon",
  traitScores: { A: 3, B: 3, C: 3, D: 3, L: 5, I: 5, EU: 30 },
  jobScores: { A: 3, B: 3, C: 3, D: 3, L: 5, I: 5, EU: 30 },
  section1WordIds: [],
  section2WordIds: [],
});
const flatPlan = buildNarrativePlan(flat);
assert.equal(flatPlan.jobBehaviorSummary.length, 1);
assert.equal(flatPlan.jobBehaviorSummary[0].id, "overall");

/** Edge: sparse words — no themes on traits. */
const sparse = surveyResultFrom({
  profilePattern: "Craftsman",
  traitScores: BENCHMARK_PROFILES[4].s1,
  jobScores: BENCHMARK_PROFILES[4].s2,
  section1WordIds: ["w1", "w2"],
  section2WordIds: [],
});
assert.equal(buildNarrativePlan(sparse).sparseWords, true);
assert.ok(!buildNarrativePlan(sparse).traitsSummary[0].themes?.length);

console.log("narrativePlan benchmarks (§7.1 + §7.4): ok");