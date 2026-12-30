/** V12/V13 §4.8 — scored word → theme behavior phrase (first match wins tie-break order). */
const ENTRIES: { words: string[]; theme: string }[] = [
  { words: ["bold", "courageous", "daring", "fearless", "venturesome"], theme: "willing to take risks" },
  { words: ["strong willed", "strong-willed", "unwavering", "resolute", "determined"], theme: "holds firm convictions" },
  { words: ["persistent", "relentless", "ambitious", "purposeful"], theme: "keeps pushing until the goal is reached" },
  { words: ["commanding", "demanding", "influential"], theme: "comfortable directing others" },
  { words: ["self-confident", "self-assured", "self-reliant"], theme: "confident and self-reliant" },
  { words: ["opportunistic", "dynamic"], theme: "quick to spot and act on opportunity" },
  { words: ["approachable", "cheerful", "endearing", "jovial", "likable", "appealing", "attractive"], theme: "warm and easy to like" },
  { words: ["talkative", "conversational", "communicative", "expressive", "outgoing"], theme: "talkative and expressive" },
  { words: ["sociable", "good mixer", "interactive", "popular", "life of the party"], theme: "enjoys being around groups of people" },
  { words: ["entertaining", "playful", "spontaneous", "fashionable"], theme: "playful and entertaining" },
  { words: ["supportive", "sensing"], theme: "attentive to and supportive of others" },
  { words: ["easy going", "easy-going", "laid back", "laid-back", "relaxed", "at ease", "comfortable", "restful"], theme: "relaxed and easygoing" },
  { words: ["calm", "even tempered", "even-tempered", "unruffled", "placid", "peaceful", "tranquil"], theme: "calm and even-tempered" },
  { words: ["patient", "unhurried", "pondering"], theme: "patient and unhurried" },
  { words: ["steady", "predictable"], theme: "steady and predictable" },
  { words: ["accepting", "modest"], theme: "accepting and modest" },
  { words: ["accurate", "precise", "meticulous", "exacting", "perfectionist", "flawless", "particular", "rigorous"], theme: "precise and exacting" },
  { words: ["thorough", "painstaking", "careful", "vigilant", "watchful"], theme: "thorough and careful" },
  { words: ["orderly", "organized", "structured", "systematic", "efficient", "consistent"], theme: "organized and orderly" },
  { words: ["compliant", "conforming", "disciplined", "strict", "stringent", "formal", "respectful", "controlled"], theme: "respects rules and discipline" },
  { words: ["traditional", "conventional", "historical"], theme: "prefers established, traditional ways" },
  { words: ["cautious", "conservative", "frugal", "thrifty"], theme: "careful about risk and resources" },
  { words: ["emotional", "sensitive", "sentimental", "aware"], theme: "emotionally responsive" },
  { words: ["moody", "temperamental", "easily excited", "restless", "rattled"], theme: "their mood can change quickly" },
  { words: ["anxious", "nervous", "fearful", "dispirited", "fragile", "frail", "ashamed", "pessimistic"], theme: "can feel uneasy or discouraged" },
  { words: ["confused", "perplexed", "easily distracted", "preoccupied", "forgetful"], theme: "can feel unsettled when things are unclear" },
  { words: ["status-conscious", "suggestible", "gullible", "chatty"], theme: "cares how others see them" },
  { words: ["cynical", "reluctant", "nit picky", "nit-picky", "acute"], theme: "can be doubtful or slow to commit" },
  { words: ["self-centered", "indulgent", "single-minded", "immature"], theme: "focused on their own preferences" },
  { words: ["inventive", "innovative", "creative", "original", "experimental", "agile"], theme: "enjoys inventing and trying new ideas" },
  { words: ["inquisitive", "perceptive", "insightful", "keen", "farsighted", "spatial"], theme: "curious and perceptive" },
  { words: ["clever", "astute", "shrewd", "savvy", "incisive", "facilitating", "fluent"], theme: "quick and resourceful in solving problems" },
  { words: ["analytical", "deductive", "intelligent", "knowledgeable"], theme: "analytical and well informed" },
];

const INVENTIVE_THEMES = new Set([
  "enjoys inventing and trying new ideas",
  "curious and perceptive",
  "quick and resourceful in solving problems",
]);

const norm = (w: string) => w.trim().toLowerCase();

const wordIndex = new Map<string, string>();
for (const row of ENTRIES) {
  for (const w of row.words) wordIndex.set(norm(w), row.theme);
}

export function themeForWord(word: string): string | null {
  return wordIndex.get(norm(word)) ?? null;
}

export function topThemesFromWords(
  words: string[],
  opts?: { ingenuityUp?: boolean; max?: number },
): string[] {
  const counts = new Map<string, number>();
  const order: string[] = [];
  for (const w of words) {
    const t = themeForWord(w);
    if (!t) continue;
    if (opts?.ingenuityUp && !INVENTIVE_THEMES.has(t)) continue;
    if (!counts.has(t)) order.push(t);
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return order
    .sort((a, b) => (counts.get(b)! - counts.get(a)!) || order.indexOf(a) - order.indexOf(b))
    .slice(0, opts?.max ?? 2);
}

import { joinPage3TheyTails, page3TheyTail } from "./planGrammar";

function themesForWeave(themes: string[]): string[] {
  const hasMood = themes.includes("their mood can change quickly");
  return themes.filter((t) => !(hasMood && t === "emotionally responsive"));
}

/** V16 §1.1 — Page 3 themes as full "They …" sentences. */
export function weavePage3Themes(base: string, themes: string[]): string {
  if (!themes.length) return base.trim();
  const tails = themesForWeave(themes).map(page3TheyTail);
  return `${base.trim()} ${joinPage3TheyTails(tails)}`.replace(/\s+/g, " ");
}

function page4ThemeVerb(t: string): string {
  const verbs: Record<string, string> = {
    "willing to take risks": "taking more risks",
    "holds firm convictions": "holding firm convictions",
    "keeps pushing until the goal is reached": "keeping at it until the goal is reached",
    "comfortable directing others": "directing others more comfortably",
    "confident and self-reliant": "staying confident and self-reliant",
    "quick to spot and act on opportunity": "acting quickly on opportunity",
    "warm and easy to like": "coming across as warm and easy to like",
    "talkative and expressive": "being more talkative and expressive",
    "enjoys being around groups of people": "spending more time with groups",
    "playful and entertaining": "showing a playful, entertaining style",
    "attentive to and supportive of others": "being more attentive and supportive",
    "relaxed and easygoing": "staying relaxed and easygoing",
    "calm and even-tempered": "staying calm and even-tempered",
    "patient and unhurried": "being patient and unhurried",
    "steady and predictable": "staying steady and predictable",
    "accepting and modest": "staying accepting and modest",
    "precise and exacting": "being precise and exacting",
    "thorough and careful": "being thorough and careful",
    "organized and orderly": "being organized and orderly",
    "respects rules and discipline": "respecting rules and discipline",
    "prefers established, traditional ways": "following established, traditional ways",
    "careful about risk and resources": "being careful about risk and resources",
    "emotionally responsive": "responding with more feeling",
    "can feel unsettled when things are unclear":
      "feeling unsettled when things are unclear, not comfortable with ambiguity",
    "can feel uneasy or discouraged": "feeling uneasy or discouraged",
    "cares how others see them": "caring how others see them",
    "can be doubtful or slow to commit": "staying slow to commit when unsure",
    "focused on their own preferences": "focusing on their own preferences",
    "enjoys inventing and trying new ideas": "using more inventive thinking",
    "curious and perceptive": "staying curious and perceptive",
    "quick and resourceful in solving problems": "solving problems quickly and resourcefully",
    "analytical and well informed": "staying analytical and well informed",
    "their mood can change quickly": "responding strongly when emotions shift",
  };
  if (verbs[t]) return verbs[t];
  if (
    t.startsWith("being ") ||
    t.startsWith("staying ") ||
    t.startsWith("feeling ") ||
    t.startsWith("taking ") ||
    t.startsWith("using ")
  ) {
    return t;
  }
  return `being ${t}`;
}

const PAGE4_TAIL_LEAD = ["which also calls for ", "with more emphasis on ", "including "] as const;

/** V17 §3 — Page 4 themes in one sentence; rotate lead-ins to reduce Grok "This includes" echoes. */
export function weavePage4Themes(base: string, themes: string[], leadIndex = 0): string {
  if (!themes.length) return base.trim();
  const bits = themes.map(page4ThemeVerb);
  const tail =
    bits.length === 1
      ? bits[0]
      : `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}`;
  const core = base.trim().replace(/\.$/, "");
  const lead = PAGE4_TAIL_LEAD[leadIndex % PAGE4_TAIL_LEAD.length];
  return `${core}, ${lead}${tail}.`;
}

export const LOGIC_DOWN_PAGE4_THEMES = new Set([
  "emotionally responsive",
  "can feel unsettled when things are unclear",
  "cares how others see them",
  "can feel uneasy or discouraged",
  "their mood can change quickly",
]);

const LOGIC_LOW_PAGE3_EXCLUDE = new Set(["focused on their own preferences", "can be doubtful or slow to commit"]);

export function filterThemesForParagraph(
  themes: string[],
  opts: { page: 3 | 4; topic: string; shift?: "up" | "down"; logicLowPage3?: boolean },
): string[] {
  let list = themes;
  if (opts.page === 4 && opts.topic === "logic" && opts.shift === "down") {
    list = list.filter((t) => LOGIC_DOWN_PAGE4_THEMES.has(t));
  }
  if (opts.logicLowPage3) {
    list = list.filter((t) => !LOGIC_LOW_PAGE3_EXCLUDE.has(t));
  }
  if (opts.page === 4 && opts.topic === "ingenuity" && opts.shift === "up") {
    const inventive = list.filter((t) => INVENTIVE_THEMES.has(t));
    const other = list.filter((t) => t === "quick and resourceful in solving problems");
    list = [...inventive, ...other].slice(0, 2);
  }
  return list.slice(0, 2);
}