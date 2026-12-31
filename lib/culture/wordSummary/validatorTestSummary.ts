import fs from "node:fs";
import path from "node:path";

export type ValidatorTestSummary = { passed: number; failed: number; at: string };

const FILE = path.join(process.cwd(), "data", "generated", "validator-tests.json");

export function readValidatorTestSummary(): ValidatorTestSummary | null {
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    const o = JSON.parse(raw) as ValidatorTestSummary;
    if (typeof o.passed !== "number" || typeof o.failed !== "number" || !o.at) return null;
    return o;
  } catch {
    return null;
  }
}

export function writeValidatorTestSummary(summary: ValidatorTestSummary): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(summary));
}
