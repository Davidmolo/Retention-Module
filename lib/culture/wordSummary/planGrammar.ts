import { themeTheyTail } from "./themeBehavior";

/** V20 §2.3 — grammatical "They …" tail from the behavior phrase. */
export function page3TheyTail(theme: string): string {
  return themeTheyTail(theme);
}

export function joinPage3TheyTails(tails: string[]): string {
  if (!tails.length) return "";
  if (tails.length === 1) return `They ${tails[0]}.`;
  const bits = tails.map((t, i) => (i === 0 ? `They ${t}` : `they ${t}`));
  if (bits.length === 2) return `${bits[0]}, and ${bits[1]}.`;
  return `${bits.slice(0, -1).join(", ")}, and ${bits[bits.length - 1]}.`;
}

function normalizePhrase(s: string): string {
  return s.replace(/\./g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export function meaningAlreadyContainsSupporting(base: string, extra: string): boolean {
  const b = normalizePhrase(base);
  const e = normalizePhrase(extra);
  if (b.includes(e)) return true;
  const words = e.split(" ").filter((w) => w.length > 4);
  if (words.length < 3) return false;
  const hit = words.filter((w) => b.includes(w)).length;
  return hit >= Math.min(words.length - 1, 4);
}

/** V16 §1.5 — plan meanings Grok must not inherit broken grammar from. */
export function plannedMeaningGrammarErrors(meaning: string): string[] {
  const errors: string[] = [];
  const m = meaning.trim();
  if (/\.\./.test(m)) errors.push("double period");
  if (/\.\s+[a-z]/.test(m)) errors.push("lowercase after sentence end");
  if (/They are \w+s\b/.test(m)) errors.push(`"They are" before third-person verb: ${m.slice(0, 80)}`);
  if (/including being \w+s\b/.test(m)) errors.push(`"including being" before bad verb: ${m.slice(0, 80)}`);
  if (/including not use\b/.test(m)) errors.push("including not use");
  if (/including stick with\b/.test(m)) errors.push("including stick with");
  if (/including check with\b/.test(m)) errors.push("including check with");
  if (/being prefers\b/.test(m)) errors.push("being prefers");
  if (/being respects\b/.test(m)) errors.push("being respects");
  if (/They are their\b/.test(m)) errors.push("They are their");
  if (/They (warm|calm|playful|relaxed|talkative|patient|precise|thorough)\b/i.test(m)) {
    errors.push(`"They" before adjective without "are": ${m.slice(0, 80)}`);
  }
  if (duplicateSupportingPhrase(m)) errors.push("duplicate supporting phrase in meaning");
  if (/not comfortable with ambiguity/i.test(m)) errors.push("not comfortable with ambiguity");
  if (/which also calls for/i.test(m)) errors.push("which also calls for");
  if (/with more emphasis on/i.test(m)) errors.push("with more emphasis on");
  for (const hit of m.matchAll(/\band to ([a-z]+)\b/gi)) {
    const before = m.slice(Math.max(0, (hit.index ?? 0) - 16), hit.index ?? 0).toLowerCase();
    if (/\b(in order|so as)\s*$/.test(before)) continue;
    errors.push(`and to ${hit[1]}`);
  }
  return errors;
}

function duplicateSupportingPhrase(m: string): boolean {
  const parts = m.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return false;
  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const a = normalizePhrase(parts[i]);
      const b = normalizePhrase(parts[j]);
      if (a.length < 25 || b.length < 25) continue;
      const wordsA = a.split(" ").filter((w) => w.length > 4);
      const overlap = wordsA.filter((w) => b.includes(w)).length;
      if (overlap >= 4) return true;
    }
  }
  return false;
}