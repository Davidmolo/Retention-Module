/**
 * Sanity-check normal-CDF dots against Mantas Round 3 QA targets (requires stored round-test sessions).
 *   node --import tsx scripts/verify-ci-cdf-dots.mjs
 */
import nextEnv from "@next/env";
import { createMysqlPool } from "./mysql-from-env.mjs";
import { scoreSurveySections } from "../lib/culture/scoring.ts";

nextEnv.loadEnvConfig(process.cwd());

const TARGETS = [
  { tag: "R11T2", pattern: "Persuader", s1: "A5 B5 C2 D2 L9 I6 EU34", s2: "A2 B1 C5 D3 L2 I2 EU25" },
  { tag: "R7T2", pattern: "Enterpriser", s1: "A8 B0 C1 D1 L1 I2 EU22", s2: "A7 B6 C1 D1 L1 I3 EU29" },
  { tag: "R8T1", pattern: "Debater", s1: "A4 B6 C7 D1 L8 I0 EU38", s2: "A2 B1 C2 D5 L5 I5 EU25" },
  { tag: "R9T2", pattern: "Specialist", s1: "A2 B1 C1 D5 L4 I2 EU28", s2: "A0 B7 C5 D4 L1 I1 EU29" },
  { tag: "R10T1", pattern: "Craftsman", s1: "A1 B1 C3 D2 L1 I3 EU21", s2: "A0 B3 C4 D3 L1 I4 EU22" },
  { tag: "R10T2", pattern: "Technical Expert", s1: "A2 B1 C1 D2 L2 I5 EU20", s2: "A2 B2 C4 D2 L1 I4 EU22" },
];

function fmt(scores, arrow) {
  const s = scores;
  return `A${s.A} B${s.B} C${s.C} D${s.D} L${s.L} I${s.I} EU${s.EU} (${arrow.toFixed(2)})`;
}

function parseTarget(line) {
  const o = {};
  for (const part of line.split(/\s+/)) {
    const m = part.match(/^([ABCDLI]|EU)(\d+)$/);
    if (m) o[m[1]] = Number(m[2]);
  }
  return o;
}

const pool = createMysqlPool();
const [rows] = await pool.query(
  `SELECT id, first_name, last_name, external_id, section1_word_ids_json, section2_word_ids_json
   FROM culture_survey_sessions WHERE status = 'completed'`,
);

let hits = 0;
for (const t of TARGETS) {
  const row = rows.find((r) => {
    const name = `${r.first_name ?? ""} ${r.last_name ?? ""}`;
    return name.includes(t.tag) || String(r.external_id ?? "").includes(t.tag);
  });
  if (!row) {
    console.log(`${t.tag}: no session in DB`);
    continue;
  }
  hits += 1;
  const s1 = JSON.parse(row.section1_word_ids_json || "[]");
  const s2 = JSON.parse(row.section2_word_ids_json || "[]");
  const r = scoreSurveySections(s1, s2);
  const exp1 = parseTarget(t.s1);
  const exp2 = parseTarget(t.s2);
  const ok =
    Object.keys(exp1).every((k) => r.traitScores[k] === exp1[k]) &&
    Object.keys(exp2).every((k) => r.jobScores[k] === exp2[k]) &&
    r.patternLabel === t.pattern;
  console.log(`${t.tag} ${ok ? "OK" : "MISMATCH"} pattern=${r.patternLabel}`);
  console.log("  S1 got", fmt(r.traitScores, r.traitArrow ?? 0), "want", t.s1);
  console.log("  S2 got", fmt(r.jobScores, r.jobArrow ?? 0), "want", t.s2);
}

await pool.end();
if (hits === 0) console.log("No round-test rows found — run QA surveys on prod then rescore.");