import { readFileSync, existsSync } from "fs";
import path from "path";
import type { WordEntry } from "./types";

let cache: WordEntry[] | null = null;

const DEMO: WordEntry[] = [
  { id: "w01", label: "Decisive", weights: { A: 2 } },
  { id: "w02", label: "Independent", weights: { A: 2, L: 1 } },
  { id: "w03", label: "Direct", weights: { A: 1, C: 1 } },
  { id: "w04", label: "Outgoing", weights: { B: 2 } },
  { id: "w05", label: "Collaborative", weights: { B: 2, D: 1 } },
  { id: "w06", label: "Persuasive", weights: { B: 1, I: 1 } },
  { id: "w07", label: "Urgent", weights: { C: 2 } },
  { id: "w08", label: "Steady", weights: { C: -1, D: 1 } },
  { id: "w09", label: "Patient", weights: { C: -2 } },
  { id: "w10", label: "Structured", weights: { D: 2 } },
  { id: "w11", label: "Detail-oriented", weights: { D: 1, L: 2 } },
  { id: "w12", label: "Rule-focused", weights: { D: 2, A: -1 } },
  { id: "w13", label: "Analytical", weights: { L: 2 } },
  { id: "w14", label: "Logical", weights: { L: 2, I: -1 } },
  { id: "w15", label: "Skeptical", weights: { L: 1, A: 1 } },
  { id: "w16", label: "Imaginative", weights: { I: 2 } },
  { id: "w17", label: "Inventive", weights: { I: 2, A: 1 } },
  { id: "w18", label: "Conceptual", weights: { I: 1, L: 1 } },
  { id: "w19", label: "Energetic", weights: { C: 1, A: 1 } },
  { id: "w20", label: "Reserved", weights: { B: -2, D: 1 } },
  { id: "w21", label: "Supportive", weights: { B: 1, D: 1 } },
  { id: "w22", label: "Competitive", weights: { A: 2, C: 1 } },
  { id: "w23", label: "Methodical", weights: { D: 2, L: 1 } },
  { id: "w24", label: "Curious", weights: { I: 1, L: 1 } },
];

function bankPath(): string {
  if (process.env.CULTURE_WORD_BANK_PATH?.trim()) {
    return process.env.CULTURE_WORD_BANK_PATH.trim();
  }
  return path.join(process.cwd(), "data", "culture", "word-bank.json");
}

export function getWordBank(): WordEntry[] {
  if (cache) return cache;
  const file = bankPath();
  if (!existsSync(file)) {
    cache = DEMO;
    return cache;
  }
  const raw = JSON.parse(readFileSync(file, "utf8")) as { words?: WordEntry[] };
  cache = raw.words?.length ? raw.words : DEMO;
  return cache;
}

export function getWordBankForSection(section: "traits" | "job"): WordEntry[] {
  return getWordBank().filter((w) => {
    const s = w.section ?? "both";
    return s === "both" || s === section;
  });
}

export function mapWordsForClient(words: WordEntry[]) {
  return words.map((w) => ({ id: w.id, label: w.label }));
}

const map = () => new Map(getWordBank().map((w) => [w.id, w]));

export function getWordById(id: string): WordEntry | undefined {
  return map().get(id);
}