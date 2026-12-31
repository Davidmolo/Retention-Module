import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { planForGrok, planUserPrompt, PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { isTestSubmission } from "./testSubmission";
import { meaningHasTheme, weavePage4Themes } from "./themeMap";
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

const OTHER_S1 = ["Talkative", "Steady", "Accurate", "Compliant", "Emotional", "Inquisitive", "Clever", "Analytical"];

function surveyFor(id: string, s1Labels: string[], s2Labels: string[] = []) {
  const p = profile(id);
  return surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: [...s1Labels, ...OTHER_S1].map((l) => slotId(l, 1)),
    section2WordIds: s2Labels.map((l) => slotId(l, 2)),
  });
}

assert.match(PLAN_SYSTEM_PROMPT, /Every paragraph that has themes in its plan must show at least one of those themes as a behavior/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not replace a theme with a generic description of the trait/);
assert.match(PLAN_SYSTEM_PROMPT, /Write each paragraph with at least 22 words and two sentences/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not use a theme as the subject of a sentence/);
assert.match(PLAN_SYSTEM_PROMPT, /When a shift has two sides, such as "more factual and less persuasive," keep both sides/);
assert.match(PLAN_SYSTEM_PROMPT, /Put a comma before "though" when it joins two clauses/);

const r11 = surveyFor("R11T2", [
  "Bold",
  "Courageous",
  "Persistent",
  "Ambitious",
  "Strong Willed",
  "Unwavering",
  "Self-confident",
]);
const r7 = surveyFor("R7T2", [
  "Bold",
  "Courageous",
  "Persistent",
  "Ambitious",
  "Strong Willed",
  "Unwavering",
  "Resolute",
  "Self-confident",
  "Self-reliant",
]);
const r11Plan = buildNarrativePlan(r11);
const r7Plan = buildNarrativePlan(r7);
const r11Auto = r11Plan.traitsSummary.find((p) => p.id === "autonomy")!;
const r7Auto = r7Plan.traitsSummary.find((p) => p.id === "autonomy")!;
assert.ok(r7Auto.themes?.includes("confident and self-reliant"), "V21 §2.4.2 R7T2 uses confident");
assert.ok(!r11Auto.themes?.includes("confident and self-reliant"), "R11T2 confident stays below two words");
assert.notDeepEqual([...(r11Auto.themes ?? [])].sort(), [...(r7Auto.themes ?? [])].sort(), "V21 §2.7.2 themes differ");

const r10 = surveyFor("R10T1", ["Bold", "Persistent", "Calm", "Patient"], [
  "Clever",
  "Astute",
  "Inventive",
  "Innovative",
]);
const r10Plan = buildNarrativePlan(r10);
const social = r10Plan.traitsSummary.find((p) => p.id === "social")!;
const ingenuity = r10Plan.traitsSummary.find((p) => p.id === "ingenuity")!;
assert.match(social.meaning, /Comfortable working independently for long stretches/);
assert.match(ingenuity.meaning, /improving what already works/);
assert.equal((ingenuity.meaning.match(/improving what already works/gi) ?? []).length, 1);

const r10Ing4 = r10Plan.jobBehaviorSummary.find((p) => p.id === "ingenuity")!;
const repeats = (r10Ing4.meaning.match(/finding a workable solution quickly/gi) ?? []).length;
assert.ok(repeats <= 1, `V21 §2.7.3 repeated theme: ${r10Ing4.meaning}`);
assert.equal(new Set(r10Ing4.themes ?? []).size, (r10Ing4.themes ?? []).length, "themes list has no duplicate");

const woven = weavePage4Themes(
  "Feels the role requires more inventive thinking; finding a workable solution quickly.",
  ["quick and resourceful in solving problems", "enjoys inventing and trying new ideas"],
);
assert.equal((woven.match(/finding a workable solution quickly/gi) ?? []).length, 1);
assert.ok(meaningHasTheme(woven, "enjoys inventing and trying new ideas"));

for (const plan of [r11Plan, r7Plan, r10Plan]) {
  const grok = planForGrok(plan);
  const prompt = planUserPrompt(plan);
  assert.ok(!/"themes"\s*:/.test(prompt), "V21 §2.7.3 prompt has no themes");
  assert.ok(!/"strength"\s*:/.test(prompt), "V21 §2.7.3 prompt has no strength");
  assert.ok(!/"themes"\s*:/.test(JSON.stringify(grok)), "saved Grok plan has no themes");
  assert.ok(!/"strength"\s*:/.test(JSON.stringify(grok)), "saved Grok plan has no strength");
  for (const p of [...plan.traitsSummary, ...plan.jobBehaviorSummary]) {
    for (const theme of p.themes ?? []) {
      const hits = p.meaning.toLowerCase().split(theme.toLowerCase()).length - 1;
      assert.ok(hits <= 1, `meaning repeats theme ${theme}: ${p.meaning}`);
    }
  }
}

const energyRejected =
  "When the workload or pace shifts for a while, this person tires from adjusting and prefers to stay close to their usual approach. They perform best when the role matches their natural style.";
const r7Payload = buildSummaryPayload(r7);
const r7Fallback = fallbackSummaryForPlan(r7Plan, r7Payload);
const energyIdx = r7Plan.traitsSummary.findIndex((p) => p.id === "energy");
const energySummary = {
  traitsSummary: r7Fallback.traitsSummary.map((p, i) => (i === energyIdx ? energyRejected : p)),
  jobBehaviorSummary: r7Fallback.jobBehaviorSummary,
};
const energyCheck = validateNarrativeForPlan(energySummary, r7Plan, r7Payload, r7, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.equal(
  energyCheck.errors.filter((e) => e.includes("self-comparison")).length,
  0,
  `V21 §4.4.1 ${energyCheck.errors.join("; ")}`,
);

for (const id of ["R11T2", "R9T2"] as const) {
  const survey = surveyResultFrom({
    profilePattern: profile(id).pattern,
    traitScores: profile(id).s1,
    jobScores: profile(id).s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const fallback = fallbackSummaryForPlan(plan, buildSummaryPayload(survey));
  assert.equal(fallback.traitsSummary.length, 8, `${id} Page 3 is 8`);
  assert.match(fallback.jobBehaviorSummary.at(-1) ?? "", /biggest change/i, `${id} overall names biggest change`);
  assert.ok(!fallback.traitsSummary.some((p) => /behavioral flexibility is moderate/i.test(p)));
  const detailIdx = plan.jobBehaviorSummary.findIndex((p) => p.id === "detail");
  if (id === "R11T2" && detailIdx >= 0) {
    assert.match(fallback.jobBehaviorSummary[detailIdx], /somewhat/i);
  }
}

assert.equal(isTestSubmission({ firstName: "BetaTestV21", lastName: "R11T2" }), true);
assert.equal(isTestSubmission({ firstName: "Jane", lastName: "Doe" }), false);

async function retryLogTest(): Promise<void> {
  const { generateNarrativeViaPlan } = await import("./llmPlanNarrative");
  const survey = surveyResultFrom({
    profilePattern: profile("R11T2").pattern,
    traitScores: profile("R11T2").s1,
    jobScores: profile("R11T2").s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const payload = buildSummaryPayload(survey);
  const fallback = fallbackSummaryForPlan(plan, payload);
  const okBody = {
    traitsSummary: plan.traitsSummary.map((p, i) => ({ id: p.id, text: fallback.traitsSummary[i] })),
    jobBehaviorSummary: plan.jobBehaviorSummary.map((p, i) => ({ id: p.id, text: fallback.jobBehaviorSummary[i] })),
  };
  const badBody = {
    traitsSummary: plan.traitsSummary.map((p) => ({
      id: p.id,
      text: p.id === "energy" ? "Too short." : fallback.traitsSummary[plan.traitsSummary.findIndex((x) => x.id === p.id)],
    })),
    jobBehaviorSummary: okBody.jobBehaviorSummary,
  };
  let calls = 0;
  const original = global.fetch;
  global.fetch = async () => {
    calls += 1;
    const body = calls === 1 ? badBody : okBody;
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(body) }, finish_reason: "stop" }] }), {
      status: 200,
    });
  };
  process.env.XAI_API_KEY = "test-key";
  const res = await generateNarrativeViaPlan(plan, survey, payload);
  global.fetch = original;
  delete process.env.XAI_API_KEY;
  assert.ok(res.retries?.some((r) => r.id === "traitsSummary[energy]"), `V21 §6.3.1 retries ${JSON.stringify(res.retries)}`);
}

retryLogTest()
  .then(() => console.log("narrativePlan V21: ok"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
