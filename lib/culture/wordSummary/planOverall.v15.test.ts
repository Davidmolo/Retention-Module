import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { buildNarrativePlan } from "./narrativePlan";
import { surveyResultFrom } from "./payload";
import { traitsOverallMeaning } from "./planOverall";

for (const profile of BENCHMARK_PROFILES) {
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const traitsOverall = plan.traitsSummary.find((p) => p.id === "overall")!;
  const jobOverall = plan.jobBehaviorSummary.find((p) => p.id === "overall");

  assert.ok(!/this pattern/i.test(traitsOverall.meaning), `${profile.id} traits overall`);
  assert.ok(!/;\s/.test(traitsOverall.meaning), `${profile.id} traits overall semicolons`);
  assert.ok(!traitsOverall.meaning.includes("taking ownership in work"), `${profile.id} fixed strength`);

  if (profile.id === "R8T1") {
    assert.match(traitsOverall.meaning, /flexibility|big-picture/i);
  }

  if (jobOverall) {
    assert.ok(!/staying more objective/i.test(jobOverall.meaning), `${profile.id} wrong logic biggest`);
  }

  if (profile.id === "R11T2" && jobOverall) {
    assert.match(jobOverall.meaning, /showing more emotion and sensitivity to people/i);
  }

  for (const p of plan.traitsSummary) {
    if (p.id !== "overall") assert.ok(p.openingStyle, `${profile.id} ${p.id} openingStyle`);
  }
}

const r11 = surveyResultFrom({
  profilePattern: "Persuader",
  traitScores: BENCHMARK_PROFILES[0].s1,
  jobScores: BENCHMARK_PROFILES[0].s2,
  section1WordIds: [],
  section2WordIds: [],
});
const overallText = traitsOverallMeaning(r11);
assert.ok(!/this pattern/i.test(overallText));

console.log("planOverall V15: ok");