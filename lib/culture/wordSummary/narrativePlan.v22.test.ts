import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { fallbackSummaryForPlan } from "./fallback";
import { buildNarrativePlan } from "./narrativePlan";
import { buildSummaryPayload, surveyResultFrom } from "./payload";
import { PLAN_SYSTEM_PROMPT } from "./promptPlan";
import { validateNarrativeForPlan } from "./validator";

function slotId(label: string, section: 1 | 2): string {
  const inv = getCiInventory();
  assert.ok(inv, "ci-inventory.json required");
  const layout = section === 1 ? inv.section1Layout : inv.section2Layout;
  const cell = layout.find((c) => c.label.toLowerCase() === label.toLowerCase());
  assert.ok(cell, `missing ${label}`);
  return cell.id;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function firstTwo(text: string): string {
  return text.trim().split(/\s+/).slice(0, 2).join(" ");
}

function profile(id: string) {
  const p = BENCHMARK_PROFILES.find((b) => b.id === id);
  assert.ok(p, id);
  return p;
}

assert.match(
  PLAN_SYSTEM_PROMPT,
  /The Page 4 overall paragraph must say which change is the biggest, using the words "biggest change," "largest shift," or "largest adjustment."/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Keep the change named in the plan/);
assert.match(PLAN_SYSTEM_PROMPT, /Put a comma before "though" when it joins two clauses/);
assert.match(PLAN_SYSTEM_PROMPT, /Write each paragraph with at least 22 words and two sentences/);

const r10 = profile("R10T1");
const r10Survey = surveyResultFrom({
  profilePattern: r10.pattern,
  traitScores: r10.s1,
  jobScores: r10.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const r10Plan = buildNarrativePlan(r10Survey);
const ingenuity = r10Plan.traitsSummary.find((p) => p.id === "ingenuity")!;
assert.match(ingenuity.meaning, /improving what already works/);
assert.equal(
  (ingenuity.meaning.match(/improving what already works/gi) ?? []).length,
  1,
  `V22 §3.5.3 ${ingenuity.meaning}`,
);

const r8 = profile("R8T1");
const r8Survey = surveyResultFrom({
  profilePattern: r8.pattern,
  traitScores: r8.s1,
  jobScores: r8.s2,
  section1WordIds: [],
  section2WordIds: [],
});
const r8Plan = buildNarrativePlan(r8Survey);
const r8Payload = buildSummaryPayload(r8Survey);
const r8Fallback = fallbackSummaryForPlan(r8Plan, r8Payload);
const missingBiggest = {
  traitsSummary: r8Fallback.traitsSummary,
  jobBehaviorSummary: r8Fallback.jobBehaviorSummary.map((p, i, all) =>
    i === all.length - 1
      ? "The job calls for paying considerably more attention to detail and procedure than usual. Several noticeable adjustments from their natural style are needed."
      : p,
  ),
};
const biggestCheck = validateNarrativeForPlan(missingBiggest, r8Plan, r8Payload, r8Survey, {
  lenientShort: true,
  lenientPage: true,
  skipStyleChecks: true,
});
assert.ok(
  biggestCheck.errors.some((e) => e.includes("biggest change")),
  `V22 §2.3.3 ${biggestCheck.errors.join("; ")}`,
);

const r11Labels = [
  "Bold",
  "Courageous",
  "Persistent",
  "Ambitious",
  "Strong Willed",
  "Unwavering",
  "Self-confident",
  "Talkative",
  "Outgoing",
  "Steady",
  "Accurate",
  "Compliant",
  "Emotional",
  "Inquisitive",
  "Clever",
  "Analytical",
];

for (const id of ["R11T2", "R9T2"] as const) {
  const p = profile(id);
  const survey = surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: id === "R11T2" ? r11Labels.map((l) => slotId(l, 1)) : [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const fallback = fallbackSummaryForPlan(plan, buildSummaryPayload(survey));
  assert.equal(fallback.traitsSummary.length, 8, `${id} Page 3 is 8`);
  assert.match(fallback.jobBehaviorSummary.at(-1) ?? "", /biggest change/i);
  assert.ok(!fallback.traitsSummary.some((t) => /behavioral flexibility is moderate/i.test(t)));
  const overall = fallback.traitsSummary.at(-1) ?? "";
  assert.ok(!/^Confident, outgoing|^Reserved, cooperative|^Independent, fast-moving/i.test(overall), overall);
  assert.match(overall, /\b(this person|they|their)\b/i, `${id} overall has a subject`);
  for (const para of [...fallback.traitsSummary, ...fallback.jobBehaviorSummary]) {
    assert.ok(wordCount(para) <= 70, `${id} over 70 words: ${wordCount(para)} ${para}`);
    assert.match(para, /[.!?]$/, `${id} full sentence: ${para}`);
  }
  for (const page of [fallback.traitsSummary, fallback.jobBehaviorSummary]) {
    const counts = new Map<string, number>();
    for (const para of page) {
      const key = firstTwo(para);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, n] of counts) {
      assert.ok(n <= 2, `${id} opening "${key}" used ${n} times`);
    }
    const thisPerson = page.filter((para) => /^This person\b/.test(para)).length;
    assert.ok(thisPerson <= 2, `${id} This person openings ${thisPerson}`);
  }
}

console.log("narrativePlan V22: ok");
