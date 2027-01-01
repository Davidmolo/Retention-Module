import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { plannedMeaningGrammarErrors } from "./planGrammar";
import { themeReversalErrors } from "./planThemeValidation";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { adverbOpeningError } from "./styleChecks";
import { weavePage4Themes } from "./themeMap";
import { validateNarrativeForPlan } from "./validator";

function slotId(label: string, section: 1 | 2): string {
  const inv = getCiInventory();
  assert.ok(inv, "ci-inventory.json required");
  const layout = section === 1 ? inv.section1Layout : inv.section2Layout;
  const cell = layout.find((c) => c.label.toLowerCase() === label.toLowerCase());
  assert.ok(cell, `missing ${label}`);
  return cell.id;
}

function fillerS1(): string[] {
  return [
    "Bold",
    "Persistent",
    "Talkative",
    "Steady",
    "Accurate",
    "Compliant",
    "Emotional",
    "Inquisitive",
    "Clever",
    "Analytical",
    "Calm",
    "Patient",
  ].map((l) => slotId(l, 1));
}

function profile(id: string) {
  const p = BENCHMARK_PROFILES.find((b) => b.id === id);
  assert.ok(p, id);
  return p;
}

function surveyFor(id: string, s2: string[] = []) {
  const p = profile(id);
  return surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: fillerS1(),
    section2WordIds: s2.map((l) => slotId(l, 2)),
  });
}

const wovenLogic = weavePage4Themes(
  "Feels the role requires considerably more emotion and sensitivity to people than they naturally show.",
  ["can feel unsettled when things are unclear", "cares how others see them"],
);
assert.match(wovenLogic, /feeling unsettled when things are unclear and caring how others see them/);

const reversed =
  'They feel the role requires considerably more emotion and sensitivity to people than they naturally show. This shows up when they must stay settled with unclear information and care about how others view their actions.';
assert.ok(
  themeReversalErrors(reversed, ["can feel unsettled when things are unclear"]).length > 0,
  "V25 R11T2 stay settled must fail",
);
assert.equal(
  themeReversalErrors(
    "This shows up when unclear information leaves them unsettled and they care about how others view their actions.",
    ["can feel unsettled when things are unclear"],
  ).length,
  0,
);

assert.match(
  PLAN_SYSTEM_PROMPT,
  /"Feeling unsettled when things are unclear" means the person feels uneasy when information is unclear/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Never write that they stay settled or stay calm with unclear information/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not start a sentence with "Behavior in."/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Do not add an example sentence to every paragraph, and do not start examples with "For example" more than once on a page/,
);

assert.equal(adverbOpeningError("Behavior in the role calls for a somewhat faster pace than they naturally prefer."), true);
assert.equal(adverbOpeningError("They feel the role calls for a somewhat faster pace than they naturally prefer."), false);

const cases: { id: string; s2: string[] }[] = [
  { id: "R11T2", s2: ["Emotional", "Sensitive", "Confused", "Calm", "Relaxed", "Thorough", "Accurate"] },
  { id: "R9T2", s2: ["Emotional", "Confused", "Anxious"] },
  { id: "R10T2", s2: ["Anxious", "Emotional", "Status-conscious"] },
  { id: "R7T2", s2: ["Approachable", "Talkative", "Sociable"] },
  { id: "R10T1", s2: ["Clever", "Inventive", "Innovative"] },
  { id: "R8T1", s2: ["Emotional", "Calm"] },
];

const bannedAndTo = /\band to (care|stay|feel|check|seek|find)\b/i;
for (const c of cases) {
  const survey = surveyFor(c.id, c.s2);
  const plan = buildNarrativePlan(survey);
  for (const p of [...plan.traitsSummary, ...plan.jobBehaviorSummary]) {
    assert.doesNotMatch(p.meaning, /liking to/i, `${c.id} ${p.id}: ${p.meaning}`);
    assert.doesNotMatch(p.meaning, bannedAndTo, `${c.id} ${p.id}: ${p.meaning}`);
    assert.equal(plannedMeaningGrammarErrors(p.meaning).length, 0, `${c.id} ${p.id}: ${p.meaning}`);
  }
}

const r11 = surveyFor("R11T2", ["Emotional", "Sensitive", "Confused"]);
const r11Plan = buildNarrativePlan(r11);
const r11Logic = r11Plan.jobBehaviorSummary.find((p) => p.id === "logic");
assert.ok(r11Logic);
assert.match(r11Logic.meaning, /feeling unsettled when things are unclear/);
assert.doesNotMatch(r11Logic.meaning, /\band to\b/i);
const r11Payload = buildSummaryPayload(r11);
const r11Fallback = fallbackSummaryForPlan(r11Plan, r11Payload);
const badLogic = {
  traitsSummary: r11Fallback.traitsSummary,
  jobBehaviorSummary: r11Fallback.jobBehaviorSummary.map((text, i) =>
    r11Plan.jobBehaviorSummary[i]?.id === "logic" ? reversed : text,
  ),
};
const badCheck = validateNarrativeForPlan(badLogic, r11Plan, r11Payload, r11, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.ok(
  badCheck.errors.some((e) => e.includes("Theme reversed")),
  badCheck.errors.join("; "),
);

console.log("narrativePlan V25: ok");
