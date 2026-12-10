/**
 * Compare XXII ciEngine output to a gold CI calibration fixture.
 *
 *   pnpm culture:parity-score -- path/to/case.json
 *   pnpm culture:parity-score -- --dir path/to/calibration-folder
 */
import fs from "node:fs";
import path from "node:path";

const TRAIT_AXES = ["A", "B", "C", "D", "L", "I"];

async function runScore(fixturePath, outPath) {
  const { spawnSync } = await import("node:child_process");
  const helper = path.join(process.cwd(), "scripts/parity-score-words-runner.mjs");
  const run = spawnSync(
    process.execPath,
    ["--import", "tsx", helper, fixturePath, outPath],
    { cwd: process.cwd(), encoding: "utf8" },
  );
  if (run.status !== 0) {
    throw new Error(run.stderr || run.stdout || "parity runner failed");
  }
  return JSON.parse(fs.readFileSync(outPath, "utf8"));
}

function readFixture(file) {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(raw.section1SlotIds) || !raw.expected) {
    throw new Error(`${file}: need section1SlotIds[] and expected{}`);
  }
  raw.section2SlotIds = raw.section2SlotIds ?? [];
  return raw;
}

function dotLine(label, got, want) {
  const parts = TRAIT_AXES.map((a) => {
    const g = got[a];
    const w = want?.[a];
    if (w == null) return `${a}=${g}`;
    const ok = g === w ? "ok" : `GOT ${g} WANT ${w}`;
    return `${a}:${ok}`;
  });
  return `${label}: ${parts.join("  ")}`;
}

async function scoreFixture(fixture) {
  const tmpFixture = path.join(process.cwd(), "scripts", "_tmp-parity-fixture.json");
  const tmpOut = path.join(process.cwd(), "scripts", "_tmp-parity-out.json");
  fs.writeFileSync(tmpFixture, JSON.stringify(fixture));
  const r = await runScore(tmpFixture, tmpOut);
  fs.unlinkSync(tmpFixture);
  fs.unlinkSync(tmpOut);
  return r;
}

function compareCase(file, fixture, r) {
  const e = fixture.expected;
  const lines = [`\n=== ${fixture.id ?? path.basename(file)} ===`];

  const traitPatternOk =
    !e.traitPattern || e.traitPattern === r.patternLabel;
  const jobPatternOk =
    !e.jobPattern || e.jobPattern === r.jobPatternLabel;
  lines.push(
    `Trait pattern: ${r.patternLabel}${e.traitPattern ? (traitPatternOk ? " (ok)" : ` (WANT ${e.traitPattern})`) : ""}`,
  );
  lines.push(
    `Job pattern: ${r.jobPatternLabel}${e.jobPattern ? (jobPatternOk ? " (ok)" : ` (WANT ${e.jobPattern})`) : ""}`,
  );

  if (e.traitDots) lines.push(dotLine("Trait dots", r.trait.scores, e.traitDots));
  if (e.jobDots) lines.push(dotLine("Job dots", r.job.scores, e.jobDots));

  if (e.traitEu != null) {
    const ok = r.trait.euRaw === e.traitEu;
    lines.push(`Trait EU: ${r.trait.euRaw}${ok ? " (ok)" : ` (WANT ${e.traitEu})`}`);
  }
  if (e.jobEu != null) {
    const ok = r.job.euRaw === e.jobEu;
    lines.push(`Job EU: ${r.job.euRaw}${ok ? " (ok)" : ` (WANT ${e.jobEu})`}`);
  }

  lines.push(`Trait raw: ${JSON.stringify(r.trait.raw)}`);
  lines.push(`Trait delta: ${JSON.stringify(r.trait.delta)}`);

  const pass =
    traitPatternOk &&
    jobPatternOk &&
    (e.traitEu == null || r.trait.euRaw === e.traitEu) &&
    (e.jobEu == null || r.job.euRaw === e.jobEu) &&
    TRAIT_AXES.every((a) => !e.traitDots || r.trait.scores[a] === e.traitDots[a]) &&
    TRAIT_AXES.every((a) => !e.jobDots || r.job.scores[a] === e.jobDots[a]);

  lines.push(pass ? "RESULT: PASS" : "RESULT: FAIL");
  return { pass, text: lines.join("\n") };
}

function listJsonFiles(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => path.join(dir, f));
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error("Usage: pnpm culture:parity-score -- case.json | --dir folder");
    process.exit(1);
  }

  let files = [];
  if (args[0] === "--dir") {
    const dir = path.resolve(args[1] ?? "data/culture/calibration");
    if (!fs.existsSync(dir)) {
      console.error(`Missing directory: ${dir}`);
      process.exit(1);
    }
    files = listJsonFiles(dir);
  } else {
    files = [path.resolve(args[0])];
  }

  let pass = 0;
  let fail = 0;
  for (const file of files) {
    const fixture = readFixture(file);
    const scored = await scoreFixture(fixture);
    const { pass: ok, text } = compareCase(file, fixture, scored);
    console.log(text);
    if (ok) pass++;
    else fail++;
  }
  if (files.length > 1) {
    console.log(`\nTotal: ${pass} pass, ${fail} fail, ${files.length} cases`);
  }
  process.exit(fail ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});