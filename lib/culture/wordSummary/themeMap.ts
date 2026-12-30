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

function themePhrase(t: string): string {
  if (t === "their mood can change quickly") {
    return "their mood can change quickly and they respond strongly to emotions";
  }
  if (t === "can be doubtful or slow to commit") return "they can be doubtful or slow to commit";
  return t;
}

function page3ThemeClause(t: string): string {
  if (t === "emotionally responsive") {
    return "their mood can change quickly and they respond strongly to emotions";
  }
  if (t === "precise and exacting" || t === "thorough and careful") return t;
  const p = themePhrase(t);
  return p.replace(/^they /, "");
}

function themesForWeave(themes: string[]): string[] {
  const hasMood = themes.includes("their mood can change quickly");
  return themes.filter((t) => !(hasMood && t === "emotionally responsive"));
}

/** V15 §4.3–4.4 — Page 3 themes as grammatical clauses, no trailing label repeat. */
export function weavePage3Themes(base: string, themes: string[]): string {
  if (!themes.length) return base.trim();
  const clauses = themesForWeave(themes).map(page3ThemeClause);
  if (clauses.length === 1) {
    return `${base.trim()} They are ${clauses[0]}.`.replace(/\s+/g, " ");
  }
  return `${base.trim()} They are ${clauses[0]}, and ${clauses[1]}.`.replace(/\s+/g, " ");
}

function page4ThemeVerb(t: string): string {
  const verbs: Record<string, string> = {
    "calm and even-tempered": "staying calm and even-tempered",
    "relaxed and easygoing": "staying relaxed and easygoing",
    "patient and unhurried": "being patient and unhurried",
    "can feel unsettled when things are unclear": "feeling unsettled when things are unclear",
    "can feel uneasy or discouraged": "feeling uneasy or discouraged",
    "cares how others see them": "caring how others see them",
    "emotionally responsive": "responding with more feeling",
    "precise and exacting": "being precise and exacting",
    "thorough and careful": "being thorough and careful",
    "warm and easy to like": "coming across as warm and easy to like",
    "enjoys being around groups of people": "spending more time with groups",
    "playful and entertaining": "showing a playful, entertaining style",
    "enjoys inventing and trying new ideas": "using more inventive thinking",
  };
  if (verbs[t]) return verbs[t];
  if (t.startsWith("being ") || t.startsWith("staying ") || t.startsWith("feeling ")) return t;
  return `being ${t}`;
}

/** V15 §4.2 — Page 4 themes as verb phrases woven into the role ask. */
export function weavePage4Themes(base: string, themes: string[]): string {
  if (!themes.length) return base.trim();
  const bits = themes.map(page4ThemeVerb);
  const tail =
    bits.length === 1
      ? bits[0]
      : `${bits.slice(0, -1).join(", ")} and ${bits[bits.length - 1]}`;
  const core = base.trim().replace(/\.$/, "");
  return `${core}, including ${tail}.`;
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