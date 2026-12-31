import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummary, fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { planUserPrompt } from "./promptPlan";
import { inventedNameErrors } from "./validator";

const FLAGGED = [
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
  "Behaviorally",
];

for (const word of FLAGGED) {
  const para = `${word} timelines and daily work still fit how this person naturally operates on the job.`;
  assert.equal(
    inventedNameErrors("traitsSummary", [para], "Persuader").length,
    0,
    `V19 §1.6.1 ${word} at sentence start must pass`,
  );
}

const v19Rejected = [
  "Tight timelines energize them and they move quickly when priorities change at work.",
  "Checking with others before acting is something they now feel the role requires of them.",
  "Accuracy and follow-through matter more in this role than they naturally prefer to give.",
  "Several of these adjustments are modest, though one stands out from the rest of the page.",
];
assert.equal(
  inventedNameErrors("jobBehaviorSummary", v19Rejected, "Persuader").length,
  0,
  "V19 §1.6.2 rejected ordinary openers must pass",
);

assert.ok(
  inventedNameErrors("traitsSummary", ["Alex works best with clear steps."]).some((e) =>
    e.includes("Alex"),
  ),
  "V19 §1.7.1",
);
assert.ok(
  inventedNameErrors("traitsSummary", ["They often ask Sarah before deciding."]).some((e) =>
    e.includes("Sarah"),
  ),
  "V19 §1.7.2",
);
assert.ok(
  inventedNameErrors("traitsSummary", ["This person relies on Alex for details."]).some((e) =>
    e.includes("Alex"),
  ),
  "V19 §1.7.3",
);

for (const id of ["R11T2", "R9T2"] as const) {
  const profile = BENCHMARK_PROFILES.find((p) => p.id === id)!;
  const survey = surveyResultFrom({
    profilePattern: profile.pattern,
    traitScores: profile.s1,
    jobScores: profile.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const payload = buildSummaryPayload(survey);
  const plan = buildNarrativePlan(survey);
  const aligned = fallbackSummaryForPlan(plan, payload);
  const legacy = fallbackSummary(payload);

  assert.equal(aligned.traitsSummary.length, plan.traitsSummary.length, `${id} plan fallback Page 3 count`);
  assert.equal(aligned.jobBehaviorSummary.length, plan.jobBehaviorSummary.length, `${id} plan fallback Page 4 count`);
  assert.match(aligned.jobBehaviorSummary.at(-1) ?? "", /biggest change/i, `${id} plan fallback overall`);

  assert.equal(legacy.traitsSummary.length, 8, `${id} template Page 3 must be 8 paragraphs`);
  assert.ok(legacy.jobBehaviorSummary.length <= 8, `${id} template Page 4 must stay within 8`);
  assert.match(legacy.jobBehaviorSummary.at(-1) ?? "", /biggest change/i, `${id} template Page 4 overall`);
  assert.ok(
    !legacy.traitsSummary.some((p) => /behavioral flexibility is moderate/i.test(p)),
    `${id} Energy fallback must not say moderate`,
  );

  const prompt = planUserPrompt(plan);
  assert.ok(!/"themes"\s*:/.test(prompt), `${id} Grok payload must not include themes`);
  assert.ok(!/"strength"\s*:/.test(prompt), `${id} Grok payload must not include strength`);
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
const detailIdx = r11Plan.jobBehaviorSummary.findIndex((p) => p.id === "detail");
assert.ok(detailIdx >= 0, "R11T2 has a detail shift");
assert.match(r11Fallback.jobBehaviorSummary[detailIdx], /somewhat/i, "R11T2 mild detail must say somewhat");
assert.ok(
  !/considerably more detail-oriented/i.test(r11Fallback.jobBehaviorSummary[detailIdx]),
  "R11T2 mild detail must not say considerably",
);
assert.match(
  r11Fallback.jobBehaviorSummary.at(-1) ?? "",
  /showing more emotion and sensitivity to people/i,
  "R11T2 fallback overall names the logic biggest change",
);

const r9 = BENCHMARK_PROFILES.find((p) => p.id === "R9T2")!;
const r9Survey = surveyResultFrom({
  profilePattern: r9.pattern,
  traitScores: r9.s1,
  jobScores: r9.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const r9Fallback = fallbackSummaryForPlan(
  buildNarrativePlan(r9Survey),
  buildSummaryPayload(r9Survey),
);
assert.match(
  r9Fallback.jobBehaviorSummary.at(-1) ?? "",
  /biggest change/i,
  "R9T2 fallback Page 4 ends with the overall paragraph",
);
assert.match(
  buildNarrativePlan(r9Survey).jobBehaviorSummary.at(-1)?.meaning ?? "",
  /biggest change/i,
  "R9T2 plan overall names the largest shift",
);

console.log("narrativePlan V19: ok");
