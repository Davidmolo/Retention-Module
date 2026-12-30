import assert from "node:assert/strict";
import { getCiInventory } from "../ciInventory";
import { BENCHMARK_PROFILES } from "./benchmarkProfiles";
import { buildNarrativePlan } from "./narrativePlan";
import { surveyResultFrom } from "./payload";

function slotId(label: string, section: 1 | 2): string {
  const inv = getCiInventory();
  assert.ok(inv, "ci-inventory.json required");
  const layout = section === 1 ? inv.section1Layout : inv.section2Layout;
  const cell = layout.find((c) => c.label === label);
  assert.ok(cell, `missing ${section === 1 ? "s1" : "s2"} slot for ${label}`);
  return cell.id;
}

/** Twelve scored Section 1 picks so themes are enabled (V12 §4.7). */
function fillerS1(skip: string[] = []): string[] {
  const labels = [
    "Bold",
    "Persistent",
    "Talkative",
    "Steady",
    "Accurate",
    "Compliant",
    "Emotional",
    "Inquisitive",
    "Clever",
    "Analytical",
    "Calm",
    "Patient",
    "Traditional",
    "Meticulous",
    "Sociable",
    "Relaxed",
  ];
  const picked = labels.filter((l) => !skip.includes(l));
  assert.ok(picked.length >= 12, `filler needs 12 words after skip: ${skip.join(",")}`);
  return picked.slice(0, 12).map((l) => slotId(l, 1));
}

function profile(id: string) {
  const p = BENCHMARK_PROFILES.find((b) => b.id === id);
  assert.ok(p, id);
  return p;
}

function themes(plan: ReturnType<typeof buildNarrativePlan>, page: 3 | 4, id: string): string[] {
  const list = page === 3 ? plan.traitsSummary : plan.jobBehaviorSummary;
  const para = list.find((p) => p.id === id);
  assert.ok(para, `${page} ${id}`);
  return para.themes ?? [];
}

/** V13 §4.1.2 — expected themes from V12 §4.8 map. */
const cases: {
  id: string;
  page: 3 | 4;
  paraId: string;
  s1Skip: string[];
  s1Extra: string[];
  s2Extra: string[];
  expect: string[];
}[] = [
    {
      id: "R10T1",
      page: 4,
      paraId: "ingenuity",
      s1Skip: ["Clever", "Inquisitive", "Analytical"],
      s1Extra: [],
      s2Extra: [slotId("Clever", 2), slotId("Inventive", 2), slotId("Innovative", 2)],
      expect: ["quick and resourceful in solving problems", "enjoys inventing and trying new ideas"],
    },
    {
      id: "R10T2",
      page: 4,
      paraId: "pace",
      s1Skip: [],
      s1Extra: [],
      s2Extra: [
        slotId("Easy Going", 2),
        slotId("Patient", 2),
        slotId("Unhurried", 2),
        slotId("Calm", 2),
      ],
      expect: ["relaxed and easygoing", "patient and unhurried"],
    },
    {
      id: "R8T1",
      page: 3,
      paraId: "social",
      s1Skip: ["Talkative"],
      s1Extra: [
        slotId("Approachable", 1),
        slotId("Entertaining", 1),
        slotId("Playful", 1),
        slotId("Sociable", 1),
      ],
      s2Extra: [],
      expect: ["warm and easy to like", "playful and entertaining"],
    },
    {
      id: "R10T1",
      page: 3,
      paraId: "logic",
      s1Skip: [],
      s1Extra: [slotId("Moody", 1), slotId("Emotional", 1), slotId("Sentimental", 1)],
      s2Extra: [],
      expect: ["their mood can change quickly", "emotionally responsive"],
    },
    {
      id: "R9T2",
      page: 3,
      paraId: "detail",
      s1Skip: ["Accurate", "Meticulous", "Traditional"],
      s1Extra: [
        slotId("Compliant", 1),
        slotId("Disciplined", 1),
        slotId("Strict", 1),
        slotId("Cautious", 1),
        slotId("Conservative", 1),
        slotId("Frugal", 1),
      ],
      s2Extra: [],
      expect: ["respects rules and discipline", "careful about risk and resources"],
    },
    {
      id: "R10T2",
      page: 4,
      paraId: "logic",
      s1Skip: [],
      s1Extra: [],
      s2Extra: [
        slotId("Emotional", 2),
        slotId("Sentimental", 2),
        slotId("Moody", 2),
        slotId("Anxious", 2),
      ],
      expect: ["emotionally responsive", "their mood can change quickly"],
    },
  ];

for (const c of cases) {
  const p = profile(c.id);
  const survey = surveyResultFrom({
    profilePattern: p.pattern,
    traitScores: p.s1,
    jobScores: p.s2,
    section1WordIds: [...fillerS1(c.s1Skip), ...c.s1Extra],
    section2WordIds: c.s2Extra,
  });
  const plan = buildNarrativePlan(survey);
  const got = themes(plan, c.page, c.paraId);
  assert.deepEqual(
    [...got].sort(),
    [...c.expect].sort(),
    `${c.id} ${c.page} ${c.paraId} got ${JSON.stringify(got)}`,
  );
}

console.log("narrativePlan theme table (V13 §4.1.2): ok");