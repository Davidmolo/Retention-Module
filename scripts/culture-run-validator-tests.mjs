import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const files = [
  "lib/culture/wordSummary/narrativePlan.v19.test.ts",
  "lib/culture/wordSummary/planThemeValidation.v17.test.ts",
  "lib/culture/wordSummary/narrativePlan.v20.test.ts",
  "lib/culture/wordSummary/narrativePlan.v21.test.ts",
  "lib/culture/wordSummary/narrativePlan.v22.test.ts",
  "lib/culture/wordSummary/narrativePlan.v23.test.ts",
  "lib/culture/wordSummary/narrativePlan.v24.test.ts",
  "lib/culture/wordSummary/narrativePlan.v25.test.ts",
  "lib/culture/wordSummary/narrativePlan.v26.test.ts",
  "lib/culture/wordSummary/narrativePlan.v27.test.ts",
  "lib/culture/wordSummary/narrativePlan.v28.test.ts",
  "lib/culture/wordSummary/narrativePlan.v29.test.ts",
  "lib/culture/wordSummary/narrativePlan.v30.test.ts",
];

let passed = 0;
let failed = 0;
for (const file of files) {
  const r = spawnSync(process.execPath, ["--import", "tsx", file], {
    stdio: "inherit",
    cwd: process.cwd(),
  });
  if (r.status === 0) passed += 1;
  else failed += 1;
}

const outDir = path.join(process.cwd(), "data", "generated");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "validator-tests.json"),
  JSON.stringify({ passed, failed, at: new Date().toISOString() }),
);
console.log(`Validator tests: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
