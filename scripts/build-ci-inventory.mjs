/**
 * Build data/culture/ci-inventory.json from reconstruction PDF tables 1.3 / 1.4.
 * Word→scale map is inferred (appendix C); not CI's proprietary key.
 */
import { writeFileSync } from "fs";
import path from "path";

const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** @type {Record<string, 'A'|'B'|'C'|'D'|'L'|'I'|null>} */
const SCALE = {};
function addScale(words, axis) {
  for (const w of words) SCALE[norm(w)] = axis;
}
addScale(
  `Ambitious Bold Commanding Courageous Daring Decisive Demanding Determined Dogmatic Fearless Farsighted Individualistic Opportunistic Persistent Purposeful Relentless Resolute Savvy Self-assured Self-centered Self-confident Self-reliant Shrewd Single-minded Strong Willed Unwavering Venturesome`.split(
    " ",
  ),
  "A",
);
addScale(
  `Appealing Approachable Attractive Chatty Cheerful Communicative Conversational Endearing Entertaining Expressive Fluent Good Mixer Influential Interactive Jovial Life of the Party Likable Loquacious Outgoing Playful Polished Popular Sociable Status-conscious Talkative Fashionable`.split(
    " ",
  ),
  "B",
);
addScale(
  `At Ease Calm Comfortable Consistent Easy Going Laid Back Patient Placid Predictable Relaxed Restful Steady Tranquil Unhurried Impulsive Restless Dynamic Spontaneous Agile Easily Excited`.split(
    " ",
  ),
  "C",
);
addScale(
  `Accurate Aware Careful Cautious Compliant Conforming Conservative Conventional Crisp Diligent Disciplined Efficient Exacting Fastidious Flawless Formal Meticulous Nit Picky Observant Old Fashioned Orderly Organized Painstaking Particular Pedantic Perfectionist Precise Prudent Respectful Rigorous Risk-averse Strict Stringent Structured Systematic Thorough Traditional Vigilant Watchful`.split(
    " ",
  ),
  "D",
);
addScale(`Analytical Controlled Deductive Even Tempered Incisive Unruffled`.split(" "), "L");
addScale(
  `Acute Astute Clever Creative Idealistic Innovative Insightful Intelligent Inventive Inquisitive Original Perceptive Resourceful Spatial Keen`.split(
    " ",
  ),
  "I",
);

for (const w of [
  "Fashionable",
  "Modest",
  "Frugal",
  "Thrifty",
  "Cynical",
  "Pessimistic",
  "Sensitive",
  "Anxious",
  "Emotional",
  "Impulsive",
  "Restless",
  "Dynamic",
  "Spontaneous",
  "Agile",
  "Easily Excited",
  "Temperamental",
  "Easily distracted",
]) {
  const n = norm(w);
  if (!SCALE[n]) {
    if (["B", "C", "L"].includes(w[0])) SCALE[n] = w[0] === "E" ? "C" : "B";
    else SCALE[n] = "C";
  }
}

for (const w of [
  "Ashamed",
  "Confused",
  "Dispirited",
  "Finite",
  "Frail",
  "Gullible",
  "Immature",
  "Indulgent",
  "Perplexed",
  "Preoccupied",
  "Sensing",
  "Suggestible",
  "Moody",
  "Nervous",
  "Rattled",
  "Forgetful",
  "Reluctant",
  "Fragile",
  "Unconcerned",
  "Historical",
  "Experimental",
]) {
  SCALE[norm(w)] = null;
}

const SECTION1_ROWS = [
  ["Self-confident", "Anxious", "Decisive", "Life of the Party", "Crisp", "Nit Picky", "Savvy", "Endearing", "Compliant"],
  ["Fashionable", "Analytical", "Formal", "Systematic", "Sentimental", "Impulsive", "Likable", "Steady", "Conservative"],
  ["Comfortable", "Demanding", "Rigorous", "Exacting", "Shrewd", "Astute", "Disciplined", "Flawless", "Loquacious"],
  ["Traditional", "Playful", "Self-assured", "Easily Excited", "Persistent", "Daring", "Restful", "Dynamic", "Moody"],
  ["Dogmatic", "Peaceful", "Attractive", "Inquisitive", "Consistent", "Communicative", "Unwavering", "Status-conscious", "Spatial"],
  ["Sensitive", "Frugal", "Patient", "Determined", "Respectful", "Placid", "Rattled", "Frail", "Sensing"],
  ["Pessimistic", "Restless", "Cautious", "Entertaining", "Perplexed", "Finite", "Intelligent", "Influential", "Polished"],
  ["Inventive", "Clever", "Historical", "Predictable", "Self-reliant", "Emotional", "Pedantic", "Relaxed", "Strict"],
  ["Strong Willed", "Fearless", "Dispirited", "Watchful", "Spontaneous", "Agile", "Resolute", "Stringent", "Strict"],
  ["Sociable", "Expressive", "Reluctant", "Fragile", "Easy Going", "Individualistic", "Chatty", "Lingering", "Easily distracted"],
  ["Modest", "Nonchalant", "Perceptive", "Keen", "Conventional", "Conversational", "Approachable", "Prudent", "Farsighted"],
  ["Thrifty", "Thorough", "Bold", "Venturesome", "Fastidious", "Laid Back", "Orderly", "Self-centered", "Acute"],
  ["Observant", "Immature", "Outgoing", "Cheerful", "Temperamental", "Vigilant", "Efficient", "Fluent", "Pondering"],
  ["Cynical", "Creative", "Unhurried", "Unruffled", "Ashamed", "Nervous", "Perfectionist", "Idealistic", "Painstaking"],
  ["Suggestible", "Relentless", "Controlled", "Conforming", "Innovative", "Incisive", "Forgetful", "Jovial", ""],
  ["Insightful", "Talkative", "Risk-averse", "Gullible", "Resourceful", "Courageous", "Deductive", "Unconcerned", ""],
  ["Ambitious", "Even Tempered", "Indulgent", "Knowledgeable", "Appealing", "Interactive", "Single-minded", "Careful", ""],
  ["Popular", "Meticulous", "Confused", "Commanding", "Tranquil", "Calm", "Facilitating", "Diligent", ""],
  ["At Ease", "Fearful", "Original", "Good Mixer", "Accurate", "Old Fashioned", "Purposeful", "Particular", ""],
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
  words.set(label, { id: `ci_${label.replace(/[^a-z0-9]+/g, "_")}`, label: display, scale: SCALE[label] ?? null });
}

const section1 = s1Order.map((label, i) => {
  const n = norm(label);
  const base = words.get(n);
  return { ...base, section: 1, sort: i };
});
const section2 = s2Order.map((label, i) => {
  const n = norm(label);
  const base = words.get(n);
  return { ...base, section: 2, sort: i };
});

const out = {
  version: 1,
  wordCount: words.size,
  section1Layout: section1.map(({ id, label }) => ({ id, label })),
  section2Layout: section2.map(({ id, label }) => ({ id, label })),
  words: [...words.values()],
};

const target = path.join(process.cwd(), "data", "culture", "ci-inventory.json");
writeFileSync(target, JSON.stringify(out, null, 2));
console.log(`Wrote ${target}: ${out.wordCount} unique words, s1=${section1.length} s2=${section2.length}`);