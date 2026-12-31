import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { buildNarrativePlan } from "./narrativePlan";
import { surveyResultFrom } from "./payload";
import { planUserPrompt } from "./promptPlan";
import { inventedNameErrors } from "./validator";

/** V18 §1.6 — R7T2 attempt 1 used Behaviorally as a sentence opener, not a name. */
const r7Attempt1 = [
  "Behaviorally this person stays reserved and task-focused in daily work with the team.",
  "Behaviorally they are guided by feelings and stay sensitive to people's situations at work.",
  "Behaviorally they feel the role requires them to be considerably more outgoing than they naturally are.",
  "Behaviorally they feel the role requires somewhat more inventive thinking than they naturally bring.",
  "They feel the role asks for several noticeable changes from how they naturally work each day.",
];
assert.equal(
  inventedNameErrors("jobBehaviorSummary", r7Attempt1, "Enterpriser").length,
  0,
  "R7T2 attempt 1 Behaviorally openers must pass the name check",
);

const named =
  "Sarah prefers a steady pace and works carefully with the team on daily tasks that need follow-through.";
assert.ok(
  inventedNameErrors("traitsSummary", [named], "Craftsman").some((e) => e.includes("Sarah")),
  "a paragraph that contains a person's name must still be rejected",
);

const namedStart =
  "Alex stays reserved and task-focused, and communicates in a factual, direct way with coworkers.";
assert.ok(
  inventedNameErrors("traitsSummary", [namedStart], "Craftsman").some((e) => e.includes("Alex")),
  "a real name at the start of a sentence must still be rejected",
);

for (const profile of BENCHMARK_PROFILES) {
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const prompt = planUserPrompt(plan);
  assert.ok(!/"themes"\s*:/.test(prompt), `${profile.id} Grok payload must not include themes`);
  assert.ok(!/"strength"\s*:/.test(prompt), `${profile.id} Grok payload must not include strength`);

  for (const p of [...plan.traitsSummary, ...plan.jobBehaviorSummary]) {
    assert.ok(
      !/not comfortable with ambiguity/i.test(p.meaning),
      `${profile.id} ${p.id} must not contain not comfortable with ambiguity`,
    );
    assert.ok(
      !/which also calls for/i.test(p.meaning),
      `${profile.id} ${p.id} must not contain which also calls for`,
    );
    assert.ok(
      !/with more emphasis on/i.test(p.meaning),
      `${profile.id} ${p.id} must not contain with more emphasis on`,
    );
  }

  if (profile.id === "R11T2" || profile.id === "R9T2") {
    const logic = plan.jobBehaviorSummary.find((p) => p.id === "logic");
    if (logic?.themes?.includes("can feel unsettled when things are unclear")) {
      assert.match(logic.meaning, /feeling unsettled when things are unclear/);
    }
  }
}

console.log("narrativePlan V18: ok");
