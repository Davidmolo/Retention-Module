import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAN_SYSTEM_PROMPT, planUserPrompt } from "./promptPlan";
import { buildNarrativePlan } from "./narrativePlan";
import { surveyResultFrom } from "./payload";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";

assert.match(
  PLAN_SYSTEM_PROMPT,
  /In two or three paragraphs on Page 3, add one short clause or sentence that shows the trait in a normal work situation, such as a meeting, a deadline, a report, or a handoff/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Build it from the planned meaning and the person's chosen words/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Write it as part of the description, not as a separate "For example" sentence/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Do not use "For example", "For instance", or "An example is"/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not invent facts about the person, their employer, or their job title/);
assert.doesNotMatch(
  PLAN_SYSTEM_PROMPT,
  /Use an example only when it adds something specific. Do not add an example sentence to every paragraph/,
);

assert.match(
  PLAN_SYSTEM_PROMPT,
  /Write each sentence so its subject is the person or the role. Do not start a sentence with "A situation that fits is when" or "A focus on"/,
);
assert.match(PLAN_SYSTEM_PROMPT, /Put a comma before "which" when it adds a comment about the whole clause/);
assert.match(PLAN_SYSTEM_PROMPT, /Do not repeat the same idea in both sentences of a paragraph/);
assert.match(
  PLAN_SYSTEM_PROMPT,
  /Do not reuse a paragraph word for word from another report. Vary the wording while keeping the meaning/,
);

const validator = readFileSync(new URL("./validator.ts", import.meta.url), "utf8");
assert.doesNotMatch(validator, /For example|concrete work situation|missing example/i);

const r10 = BENCHMARK_PROFILES.find((p) => p.id === "R10T2")!;
const survey = surveyResultFrom({
  profilePattern: r10.pattern,
  traitScores: r10.s1,
  jobScores: r10.s2,
  section1WordIds: [],
  section2WordIds: [],
});
assert.match(planUserPrompt(buildNarrativePlan(survey), ["Analytical", "Incisive"]), /Chosen words: Analytical, Incisive/);

console.log("narrativePlan V26: ok");
