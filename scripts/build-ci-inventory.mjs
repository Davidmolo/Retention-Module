/**
 * Build data/culture/ci-inventory.json from reconstruction PDF tables 1.3 / 1.4
 * and the inferred v17 candidate key. Not Culture Index's proprietary key.
 */
import { readFileSync, writeFileSync } from "fs";
import path from "path";

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
const AXES = new Set(["A", "B", "C", "D", "L", "I"]);

function loadKeyV17() {
  const file = path.join(process.cwd(), "data", "culture", "ci-key-v17.csv");
  const lines = readFileSync(file, "utf8").trim().split(/\r?\n/).slice(1);
  /** @type {Map<string, { scale: string | null, eu: boolean }>} */
  const key = new Map();
  for (const line of lines) {
    const [word, scale, eu] = line.split(",");
    if (!word || !scale) throw new Error(`Bad v17 key row: ${line}`);
    key.set(norm(word), {
      scale: AXES.has(scale) ? scale : null,
      eu: eu === "1",
    });
  }
  if (key.size !== 174) throw new Error(`v17 key has ${key.size} words, expected 174`);
  return key;
}

const KEY = loadKeyV17();

const SECTION1_ROWS = [
  ["Self-confident", "Anxious", "Decisive", "Life of the Party", "Crisp", "Nit Picky", "Savvy", "Endearing", "Compliant"],
  ["Fashionable", "Analytical", "Formal", "Systematic", "Sentimental", "Impulsive", "Aware", "Steady", "Conservative"],
  ["Comfortable", "Demanding", "Rigorous", "Exacting", "Shrewd", "Astute", "Likable", "Flawless", "Loquacious"],
  ["Traditional", "Playful", "Self-assured", "Easily Excited", "Persistent", "Daring", "Restful", "Precise", "Moody"],
  ["Dogmatic", "Peaceful", "Attractive", "Inquisitive", "Consistent", "Communicative", "Disciplined", "Status-conscious", "Spatial"],
  ["Sensitive", "Frugal", "Patient", "Determined", "Respectful", "Placid", "Rattled", "Frail", "Sensing"],
  ["Pessimistic", "Restless", "Cautious", "Entertaining", "Perplexed", "Finite", "Intelligent", "Influential", "Polished"],
  ["Inventive", "Clever", "Historical", "Predictable", "Self-reliant", "Emotional", "Unwavering", "Dynamic", "Supportive"],
  ["Strong Willed", "Fearless", "Dispirited", "Watchful", "Spontaneous", "Agile", "Relaxed", "Stringent", "Strict"],
  ["Sociable", "Expressive", "Reluctant", "Fragile", "Easy Going", "Individualistic", "Pedantic", "Lingering", "Easily distracted"],
  ["Modest", "Nonchalant", "Perceptive", "Keen", "Conventional", "Conversational", "Chatty", "Prudent", "Farsighted"],
  ["Thrifty", "Thorough", "Bold", "Venturesome", "Fastidious", "Laid Back", "Resolute", "Self-centered", "Acute"],
  ["Observant", "Immature", "Outgoing", "Cheerful", "Temperamental", "Vigilant", "Approachable", "Fluent", "Pondering"],
  ["Cynical", "Creative", "Unhurried", "Unruffled", "Ashamed", "Nervous", "Orderly", "Idealistic", "Painstaking"],
  ["Suggestible", "Relentless", "Controlled", "Conforming", "Innovative", "Incisive", "Efficient", "Jovial", ""],
  ["Insightful", "Talkative", "Risk-averse", "Gullible", "Resourceful", "Courageous", "Perfectionist", "Unconcerned", ""],
  ["Ambitious", "Even Tempered", "Indulgent", "Knowledgeable", "Appealing", "Interactive", "Forgetful", "Careful", ""],
  ["Popular", "Meticulous", "Confused", "Commanding", "Tranquil", "Calm", "Single-minded", "Diligent", ""],
  ["At Ease", "Fearful", "Original", "Good Mixer", "Accurate", "Old Fashioned", "Deductive", "Facilitating", ""],
  ["Structured", "Experimental", "Opportunistic", "Accepting", "Organized", "Preoccupied", "Purposeful", "Particular", ""],
];

const SECTION2_ROWS = [
  ["Resourceful", "Pondering", "Ashamed", "Experimental", "Formal", "Good Mixer", "Watchful", "Finite", "Conforming"],
  ["Supportive", "Nit Picky", "Astute", "Idealistic", "Peaceful", "Relaxed", "Confused", "Perplexed", "Pedantic"],
  ["Accepting", "Dispirited", "Fastidious", "Jovial", "Painstaking", "Flawless", "Insightful", "Keen", "Appealing"],
  ["Risk-averse", "Original", "Dynamic", "At Ease", "Anxious", "Immature", "Purposeful", "Demanding", "Approachable"],
  ["Gullible", "Bold", "Sociable", "Traditional", "Agile", "Farsighted", "Rigorous", "Easy Going", "Orderly"],
  ["Spatial", "Attractive", "Calm", "Cynical", "Dogmatic", "Persistent", "Placid", "Strict", "Chatty"],
  ["Resolute", "Systematic", "Controlled", "Shrewd", "Perfectionist", "Outgoing", "Thorough", "Self-centered", "Fluent"],
  ["Fashionable", "Precise", "Restless", "Self-confident", "Courageous", "Modest", "Frail", "Venturesome", "Diligent"],
  ["Laid Back", "Emotional", "Incisive", "Popular", "Expressive", "Respectful", "Inventive", "Entertaining", "Particular"],
  ["Careful", "Innovative", "Fearless", "Steady", "Unhurried", "Reluctant", "Historical", "Determined", "Meturious"],
  ["Preoccupied", "Daring", "Conversational", "Conventional", "Organized", "Perceptive", "Prudent", "Cautious", "Disciplined"],
  ["Intelligent", "Sensing", "Unconcerned", "Sensitive", "Easily Excited", "Pessimistic", "Strong Willed", "Fragile", "Thrifty"],
  ["Commanding", "Tranquil", "Compliant", "Analytical", "Creative", "Playful", "Likable", "Predictable", "Old Fashioned"],
  ["Cheerful", "Frugal", "Rattled", "Ambitious", "Relentless", "Patient", "Status-conscious", "Indulgent", "Crisp"],
  ["Lingering", "Impulsive", "Clever", "Communicative", "Talkative", "Vigilant", "Structured", "Nervous", ""],
  ["Efficient", "Inquisitive", "Decisive", "Comfortable", "Even Tempered", "Suggestible", "Sentimental", "Conservative", ""],
  ["Moody", "Opportunistic", "Loquacious", "Accurate", "Stringent", "Deductive", "Savvy", "Easily Distracted", ""],
  ["Knowledgeable", "Endearing", "Nonchalant", "Forgetful", "Fearful", "Influential", "Unwavering", "Self-reliant", ""],
  ["Aware", "Restful", "Observant", "Facilitating", "Acute", "Spontaneous", "Polished", "Life of the Party", ""],
  ["Interactive", "Exacting", "Temperamental", "Individualistic", "Self-assured", "Consistent", "Unruffled", "Single-minded", ""],
];

SECTION2_ROWS[9][8] = "Meticulous";

function columnOrder(rows, colNineRows = 14) {
  const out = [];
  for (let c = 0; c < 9; c++) {
    const limit = c === 8 ? colNineRows : rows.length;
    for (let r = 0; r < limit; r++) {
      const label = rows[r]?.[c]?.trim();
      if (label) out.push(label);
    }
  }
  return out;
}

function buildSection(orderLabels, sectionKey, usedIds) {
  return orderLabels.map((label, idx) => {
    const n = norm(label);
    let id = `ci_${sectionKey}_${n.replace(/[^a-z0-9]+/g, "_")}`;
    if (usedIds.has(id)) id = `${id}_${idx}`;
    usedIds.add(id);
    return {
      id,
      label,
      scale: SCALE[n] ?? null,
      col: Math.floor(idx / 20) + 1,
    };
  });
}

const used = new Set();
const s1Order = columnOrder(SECTION1_ROWS);
const s2Order = columnOrder(SECTION2_ROWS);
const words = new Map();
for (const label of [...new Set([...s1Order, ...s2Order].map((l) => norm(l)))]) {
  const display = s1Order.find((l) => norm(l) === label) ?? s2Order.find((l) => norm(l) === label);
  const keyed = KEY.get(label);
  if (!keyed) throw new Error(`v17 key missing word: ${display}`);
  words.set(label, {
    id: `ci_${label.replace(/[^a-z0-9]+/g, "_")}`,
    label: display,
    scale: keyed.scale,
    eu: keyed.eu,
  });
}

const section1 = s1Order.map((label, i) => {
  const n = norm(label);
  const base = words.get(n);
  return {
    id: `s1-${i}`,
    wordId: base.id,
    label,
  };
});
const section2 = s2Order.map((label, i) => {
  const n = norm(label);
  const base = words.get(n);
  return {
    id: `s2-${i}`,
    wordId: base.id,
    label,
  };
});

const out = {
  version: 3,
  key: "v17",
  wordCount: words.size,
  section1Layout: section1,
  section2Layout: section2,
  words: [...words.values()],
};

const target = path.join(process.cwd(), "data", "culture", "ci-inventory.json");
writeFileSync(target, JSON.stringify(out, null, 2));
console.log(`Wrote ${target}: ${out.wordCount} unique words, s1=${section1.length} s2=${section2.length}`);