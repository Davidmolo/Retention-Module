import assert from "node:assert/strict";
import { narrativeForSession } from "./narrativeStore";

async function run(): Promise<void> {
  const pending = await narrativeForSession({
    id: "test-pending",
    patternLabel: "Persuader",
    traitScores: { A: 5, B: 5, C: 2, D: 2, L: 9, I: 6, EU: 34 },
    jobScores: { A: 2, B: 1, C: 5, D: 3, L: 2, I: 2, EU: 25 },
    traitsSummary: null,
    jobBehaviorSummary: null,
    narrativeStatus: "generating",
  });
  assert.equal(pending, null);
}

run()
  .then(() => console.log("narrative pending acceptance (§7.6): ok"))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });