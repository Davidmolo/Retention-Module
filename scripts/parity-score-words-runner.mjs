/** Child runner: score one fixture via tsx (invoked by parity-score-words.mjs). */
import fs from "node:fs";
import { scoreCiSession } from "../lib/culture/ciEngine.ts";

const fixturePath = process.argv[2];
const outPath = process.argv[3];
const fixture = JSON.parse(fs.readFileSync(fixturePath, "utf8"));
const r = scoreCiSession(fixture.section1SlotIds, fixture.section2SlotIds ?? []);
fs.writeFileSync(
  outPath,
  JSON.stringify({
    patternLabel: r.patternLabel,
    jobPatternLabel: r.jobPatternLabel,
    trait: { scores: r.trait.scores, euRaw: r.trait.euRaw, raw: r.trait.raw, delta: r.trait.delta },
    job: { scores: r.job.scores, euRaw: r.job.euRaw, raw: r.job.raw, delta: r.job.delta },
  }),
);