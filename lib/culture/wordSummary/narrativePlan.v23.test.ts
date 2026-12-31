import assert from "node:assert/strict";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { adverbOpeningError, fixThoughComma } from "./styleChecks";
import { validateNarrativeForPlan } from "./validator";

function profile(id: string) {
  const p = BENCHMARK_PROFILES.find((b) => b.id === id);
  assert.ok(p, id);
  return p;
}

function surveyFor(id: string) {
  const p = profile(id);
  return surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
}

assert.match(
  PLAN_SYSTEM_PROMPT,
  /If the Page 4 overall meaning says the adjustments are fairly small, do not name a largest or biggest shift/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Say only that the adjustments are small and manageable/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Do not use the same follow-up phrase, such as "This shows up" or "They find themselves," more than once on a page/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Do not start a sentence with "Behavior in the role."/);

assert.equal(
  fixThoughComma("Most of these adjustments are modest though one stands out"),
  "Most of these adjustments are modest, though one stands out",
);
assert.equal(
  fixThoughComma("Mastering details on their own stands out as a strength though they may advance"),
  "Mastering details on their own stands out as a strength, though they may advance",
);
assert.equal(fixThoughComma("They stay close even though the pace changes."), "They stay close even though the pace changes.");
assert.equal(fixThoughComma("They speak as though the role already fits."), "They speak as though the role already fits.");
assert.equal(
  fixThoughComma("Most of these adjustments are modest, though one stands out"),
  "Most of these adjustments are modest, though one stands out",
);

assert.equal(adverbOpeningError("Behaviorally they adjust by emphasizing facts over influence in conversations."), true);
assert.equal(adverbOpeningError("Naturally they prefer a steady pace at work."), true);
assert.equal(adverbOpeningError("Generally they keep exchanges brief and factual."), true);
assert.equal(adverbOpeningError("They prefer straightforward exchanges and stay somewhat reserved."), false);
assert.equal(adverbOpeningError("Currently they keep a steady pace on routine work."), false);

const r10 = surveyFor("R10T1");
const r10Plan = buildNarrativePlan(r10);
const r10Payload = buildSummaryPayload(r10);
const r10Fallback = fallbackSummaryForPlan(r10Plan, r10Payload);
const r10Overall = r10Plan.jobBehaviorSummary.find((p) => p.id === "overall")!;
r10Overall.meaning =
  "These adjustments are fairly small, so they are likely to be manageable. The role asks for some changes, but nothing far from how they naturally work.";
const badOverall = {
  traitsSummary: r10Fallback.traitsSummary,
  jobBehaviorSummary: r10Fallback.jobBehaviorSummary.map((p, i, all) =>
    i === all.length - 1
      ? "In this position the adjustments needed stay fairly small and manageable overall. The largest shift involves becoming more outgoing, yet it remains close to their natural style."
      : p,
  ),
};
const badCheck = validateNarrativeForPlan(badOverall, r10Plan, r10Payload, r10, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.ok(
  badCheck.errors.some((e) => e.includes("must not name a largest or biggest shift")),
  badCheck.errors.join("; "),
);

const goodOverall = {
  traitsSummary: r10Fallback.traitsSummary,
  jobBehaviorSummary: r10Fallback.jobBehaviorSummary.map((p, i, all) =>
    i === all.length - 1
      ? "These adjustments are fairly small, so they are likely to be manageable. The role asks for some changes, but nothing far from how they naturally work."
      : p,
  ),
};
const goodCheck = validateNarrativeForPlan(goodOverall, r10Plan, r10Payload, r10, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.equal(
  goodCheck.errors.filter((e) => e.includes("largest or biggest")).length,
  0,
  goodCheck.errors.join("; "),
);

for (const id of ["R11T2", "R7T2", "R8T1", "R9T2", "R10T2"] as const) {
  const survey = surveyFor(id);
  const plan = buildNarrativePlan(survey);
  const overall = plan.jobBehaviorSummary.find((p) => p.id === "overall");
  assert.ok(overall && /biggest change/i.test(overall.meaning), `${id} plan still names biggest change`);
}

console.log("narrativePlan V23: ok");
