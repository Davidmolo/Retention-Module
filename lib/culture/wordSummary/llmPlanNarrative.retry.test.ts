import assert from "node:assert/strict";
import { failureFromHttpStatus, NARRATIVE_FAILURE } from "./narrativeFailure";

assert.equal(failureFromHttpStatus(429), NARRATIVE_FAILURE.RATE_LIMITED);
assert.equal(failureFromHttpStatus(401), NARRATIVE_FAILURE.MISSING_API_KEY);
assert.equal(failureFromHttpStatus(503), NARRATIVE_FAILURE.HTTP_ERROR);

async function run(): Promise<void> {
  const { generateNarrativeViaPlan } = await import("./llmPlanNarrative");
  const { buildNarrativePlan } = await import("./narrativePlan");
  const { surveyResultFrom, buildSummaryPayload } = await import("./payload");
  const { BENCHMARK_PROFILES } = await import("./benchmarkProfiles");

  const p = BENCHMARK_PROFILES[0];
  const survey = surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: [],
    section2WordIds: [],
  });
  const plan = buildNarrativePlan(survey);
  const payload = buildSummaryPayload(survey);

  let calls = 0;
  const original = global.fetch;
  global.fetch = async () => {
    calls += 1;
    if (calls === 1) {
      return new Response("rate limited", { status: 429, headers: { "retry-after": "0" } });
    }
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: "not json" }, finish_reason: "stop" }],
      }),
      { status: 200 },
    );
  };

  process.env.XAI_API_KEY = "test-key";
  const res = await generateNarrativeViaPlan(plan, survey, payload, { surveyId: "test-retry" });
  assert.ok(calls >= 2, "expected transport retry after 429");
  assert.equal(res.narrative, null);
  assert.equal(res.reason, NARRATIVE_FAILURE.INVALID_JSON);

  calls = 0;
  global.fetch = async () => new Response("nope", { status: 401 });
  const res401 = await generateNarrativeViaPlan(plan, survey, payload);
  assert.equal(res401.reason, NARRATIVE_FAILURE.MISSING_API_KEY);

  calls = 0;
  global.fetch = async () => {
    calls += 1;
    const err = new Error("aborted");
    err.name = "TimeoutError";
    throw err;
  };
  process.env.XAI_API_KEY = "test-key";
  const resTimeout = await generateNarrativeViaPlan(plan, survey, payload);
  assert.equal(resTimeout.reason, NARRATIVE_FAILURE.TIMEOUT);

  global.fetch = original;
  delete process.env.XAI_API_KEY;
}

run()
  .then(() => console.log("llmPlanNarrative retry tests (§7.5): ok"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });