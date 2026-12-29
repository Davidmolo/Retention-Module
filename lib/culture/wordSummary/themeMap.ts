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

/** Fold theme phrases into plan meaning (V13 §4.2.1). */
export function meaningWithThemes(base: string, themes: string[]): string {
  if (!themes.length) return base;
  const parts = themes.map((t) => {
    if (t === "their mood can change quickly") {
      return "Their mood can change quickly, and they respond strongly to emotions.";
    }
    if (t === "can be doubtful or slow to commit") {
      return "They can be doubtful or slow to commit.";
    }
    return t.charAt(0).toUpperCase() + t.slice(1) + ".";
  });
  return `${base.trim()} ${parts.join(" ")}`.trim();
}