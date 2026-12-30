import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { buildNarrativePlan } from "./narrativePlan";
import { plannedMeaningGrammarErrors } from "./planGrammar";
import { surveyResultFrom } from "./payload";

for (const profile of BENCHMARK_PROFILES) {
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  for (const p of [...plan.traitsSummary, ...plan.jobBehaviorSummary]) {
    const errs = plannedMeaningGrammarErrors(p.meaning);
    assert.equal(errs.length, 0, `${profile.id} ${p.id}: ${errs.join("; ")} — ${p.meaning.slice(0, 100)}`);
  }
}

console.log("narrativePlan grammar V16: ok");