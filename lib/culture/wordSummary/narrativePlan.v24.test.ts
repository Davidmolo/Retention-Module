import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { plannedMeaningGrammarErrors } from "./planGrammar";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { fixSoComma, fixThoughComma } from "./styleChecks";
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

function profile(id: string) {
  const p = BENCHMARK_PROFILES.find((b) => b.id === id);
  assert.ok(p, id);
  return p;
}

function sentences(text: string): number {
  return text.trim().split(/(?<=[.!?])\s+/).filter(Boolean).length;
}

assert.match(
  PLAN_SYSTEM_PROMPT,
  /In two or three paragraphs on Page 3, add one short clause or sentence that shows the trait in a normal work situation/,
);

assert.equal(
  fixSoComma("These adjustments are fairly small so they are likely to be manageable for this person."),
  "These adjustments are fairly small, so they are likely to be manageable for this person.",
);
assert.equal(
  fixSoComma("These adjustments are fairly small, so they are likely to be manageable for this person."),
  "These adjustments are fairly small, so they are likely to be manageable for this person.",
);
assert.equal(fixSoComma("They stay close and so they keep the pace."), "They stay close and so they keep the pace.");
assert.equal(
  fixThoughComma("Most of these adjustments are modest though one stands out"),
  "Most of these adjustments are modest, though one stands out",
);

const woven = weavePage4Themes(
  "Feels the role requires more inventive thinking.",
  ["quick and resourceful in solving problems", "enjoys inventing and trying new ideas"],
);
assert.doesNotMatch(woven, /liking to/i);
assert.match(woven, /finding a workable solution quickly and inventing and testing new ideas/);
assert.equal(plannedMeaningGrammarErrors(woven).length, 0, woven);

const r10 = profile("R10T1");
const r10Survey = surveyResultFrom({
  profilePattern: r10.pattern,
  traitScores: r10.s1,
  jobScores: r10.s2,
  section1WordIds: [],
  section2WordIds: ["Clever", "Astute", "Inventive", "Innovative"].map((l) => slotId(l, 2)),
});
const r10Plan = buildNarrativePlan(r10Survey);
const r10Meanings = [...r10Plan.traitsSummary, ...r10Plan.jobBehaviorSummary].map((p) => p.meaning).join(" ");
assert.doesNotMatch(r10Meanings, /liking to/i);

for (const id of ["R11T2", "R9T2"] as const) {
  const p = profile(id);
  const survey = surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const payload = buildSummaryPayload(survey);
  const fallback = fallbackSummaryForPlan(plan, payload);
  const energyIdx = plan.traitsSummary.findIndex((x) => x.id === "energy");
  const energy = fallback.traitsSummary[energyIdx] ?? "";
  assert.ok(sentences(energy) >= 2, `${id} fallback Energy has two sentences: ${energy}`);
  const check = validateNarrativeForPlan(fallback, plan, payload, survey, {
    lenientShort: true,
    lenientPage: true,
    skipStyleChecks: true,
  });
  assert.equal(check.ok, true, `${id} fallback accuracy: ${check.errors.join("; ")}`);
}

console.log("narrativePlan V24: ok");
