import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummary, fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { assignOpeningStyles } from "./planOpeningStyles";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { planUserPrompt, PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { themeReversalErrors } from "./planThemeValidation";
import { adverbOpeningError, repeatedOpeningFailures } from "./styleChecks";
import { isTestSubmission, forceFallbackForTest } from "./testSubmission";
import { inventedNameErrors } from "./validator";
import { weavePage3Themes } from "./themeMap";

const NAME_PASS = [
  "Behaviorally",
  "Tight",
  "Long",
  "Uncertainty",
  "Checking",
  "Respecting",
  "Pressing",
  "Extended",
  "Lack",
  "Consulting",
  "Following",
  "Maintaining",
  "Responding",
  "Paying",
  "Greater",
  "Accuracy",
  "Unclear",
  "Tolerating",
  "Staying",
  "Several",
  "Short",
  "Precision",
  "Vague",
  "Handling",
  "Remaining",
  "Multiple",
  "Otherwise",
  "Naturally",
  "Generally",
  "Typically",
  "Usually",
];

for (const word of NAME_PASS) {
  const para = `${word} timelines and daily work still fit how this person naturally operates on the job.`;
  assert.equal(inventedNameErrors("traitsSummary", [para]).length, 0, `V20 §5.3.1 ${word}`);
}

assert.ok(
  inventedNameErrors("jobBehaviorSummary", ["They often ask Sarah before deciding."]).some((e) =>
    e.includes("Sarah"),
  ),
  "V20 §5.3.2 Sarah",
);
assert.ok(
  inventedNameErrors("traitsSummary", ["This person relies on Alex for details."]).some((e) =>
    e.includes("Alex"),
  ),
  "V20 §5.3.2 Alex",
);
assert.ok(
  inventedNameErrors("traitsSummary", ["Alex works best with clear steps."]).some((e) =>
    e.includes("Alex"),
  ),
  "V20 §5.3.3 Alex start",
);

const bad =
  "They also sense they must handle uncertainty without discomfort and pay attention to others' perceptions of them.";
assert.ok(
  themeReversalErrors(bad, ["feeling unsettled when things are unclear"]).length > 0,
  "V20 §5.4.1",
);
assert.equal(
  themeReversalErrors("They feel unsettled when things are unclear and care about how others see them.", [
    "feeling unsettled when things are unclear",
  ]).length,
  0,
  "V20 §5.4.2",
);

const r11Page4 = [
  "This person feels the role requires considerably more emotion and sensitivity to people than they naturally show.",
  "This person feels the role gives considerably less room for their inventive thinking than they naturally use.",
  "This person feels the role requires a considerably slower, steadier pace than they naturally prefer.",
  "This person feels the role requires them to be considerably more factual and less persuasive than they naturally are.",
  "They use less drive than they naturally bring when the current work environment does not ask them to stretch.",
];
assert.deepEqual(repeatedOpeningFailures(r11Page4), [2, 3], "V20 §5.5.1 third and fourth marked");
assert.deepEqual(
  repeatedOpeningFailures([
    "They put people at ease quickly when they join a group at work.",
    "Their pace stays steady and they finish one task before starting the next.",
    "This person checks every detail and follows set procedures on the job.",
    "When workload shifts they stay with the task until it is finished.",
  ]),
  [],
  "V20 §5.5.2",
);

assert.equal(adverbOpeningError("Behaviorally, this person feels the role gives somewhat less room."), true);
assert.equal(adverbOpeningError("This person feels the role gives somewhat less room."), false);

const social = weavePage3Themes("Highly outgoing and persuasive, and builds rapport easily.", [
  "warm and easy to like",
  "talkative and expressive",
]);
assert.match(social, /put people at ease quickly/);
assert.match(social, /talk openly and show feeling/);
assert.doesNotMatch(social, /warm and easy to like/);

assert.match(PLAN_SYSTEM_PROMPT, /Describe each theme as something the person does or experiences at work/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not start more than two paragraphs on the same page with the same first two words/);
assert.match(PLAN_SYSTEM_PROMPT, /Page 3 paragraph: 22 to 45 words/);

const styles = [
  { id: "a" },
  { id: "b" },
  { id: "c" },
  { id: "d" },
  { id: "e" },
  { id: "f" },
  { id: "g" },
  { id: "overall" },
] as { id: string; openingStyle?: import("./planOpeningStyles").OpeningStyle }[];
assignOpeningStyles(styles, 4);
const styleCounts = new Map<string, number>();
for (const p of styles) {
  styleCounts.set(p.openingStyle ?? "", (styleCounts.get(p.openingStyle ?? "") ?? 0) + 1);
}
for (const [style, n] of styleCounts) {
  assert.ok(n <= 2, `Page 4 openingStyle ${style} used ${n} times`);
}

assert.equal(isTestSubmission({ firstName: "BetaTestV20", lastName: "R11T2" }), true);
assert.equal(isTestSubmission({ firstName: "Jane", lastName: "Doe" }), false);
const prevFlag = process.env.FORCE_FALLBACK_FOR_TEST;
process.env.FORCE_FALLBACK_FOR_TEST = "true";
assert.equal(forceFallbackForTest(false), false, "live submissions never force fallback");
assert.equal(forceFallbackForTest(true), true);
process.env.FORCE_FALLBACK_FOR_TEST = prevFlag;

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
  const prompt = planUserPrompt(plan);
  assert.ok(!/"themes"\s*:/.test(prompt), `${profile.id} no themes field`);
  assert.ok(!/"strength"\s*:/.test(prompt), `${profile.id} no strength field`);

  const aligned = fallbackSummaryForPlan(plan, payload);
  const legacy = fallbackSummary(payload);
  assert.equal(legacy.traitsSummary.length, 8, `${profile.id} fallback Page 3 is 8`);
  assert.ok(aligned.jobBehaviorSummary.length <= 8, `${profile.id} fallback Page 4 within 8`);
  assert.match(aligned.jobBehaviorSummary.at(-1) ?? "", /biggest change|already fits|fairly small|adjustments/i);
  assert.ok(
    !legacy.traitsSummary.some((p) => /behavioral flexibility is/i.test(p)),
    `${profile.id} no behavioral flexibility is`,
  );
  assert.ok(
    !aligned.traitsSummary.some((p) => /behavioral flexibility is/i.test(p)),
    `${profile.id} plan fallback no behavioral flexibility is`,
  );

  const energy = plan.jobBehaviorSummary.find((p) => p.id === "energy");
  if (energy) {
    assert.ok(
      !(/less drive/i.test(energy.meaning) && /not using all of their usual drive/i.test(energy.meaning)),
      `${profile.id} energy meaning must not repeat drive`,
    );
  }
}

const r11 = BENCHMARK_PROFILES.find((p) => p.id === "R11T2")!;
const r11Survey = surveyResultFrom({
  profilePattern: r11.pattern,
  traitScores: r11.s1,
  jobScores: r11.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const r11Plan = buildNarrativePlan(r11Survey);
const r11Fallback = fallbackSummaryForPlan(r11Plan, buildSummaryPayload(r11Survey));
assert.match(r11Fallback.jobBehaviorSummary.at(-1) ?? "", /showing more emotion and sensitivity to people/i);
const detailIdx = r11Plan.jobBehaviorSummary.findIndex((p) => p.id === "detail");
if (detailIdx >= 0) {
  assert.match(r11Fallback.jobBehaviorSummary[detailIdx], /somewhat/i);
  assert.ok(!/considerably more detail-oriented/i.test(r11Fallback.jobBehaviorSummary[detailIdx]));
}

console.log("narrativePlan V20: ok");
