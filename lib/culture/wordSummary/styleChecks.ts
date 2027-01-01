/** V20 §3.4 — repeated openings and adverb openers. */

export const REPEATED_OPENING_RETRY =
  "Repeated opening: start this paragraph differently from the other paragraphs on this page.";
export const ADVERB_OPENING_RETRY =
  "Do not start with an adverb. Start with the person or the situation.";

export function openingKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z' ]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");
}

export function repeatedOpeningFailures(paragraphs: string[]): number[] {
  const seen: Record<string, number> = {};
  const failed: number[] = [];
  paragraphs.forEach((p, i) => {
    const key = openingKey(p);
    seen[key] = (seen[key] || 0) + 1;
    if (seen[key] > 2) failed.push(i);
  });
  return failed;
}

export function adverbOpeningError(text: string): boolean {
  return /^(behaviorally|naturally|generally|behavior in)\b/i.test(text.trim());
}

/** V23 §3.3.2 — comma before though when it joins two clauses. */
export function fixThoughComma(text: string): string {
  return text.replace(/([^,\s])\s+though\s+/g, (m, prev, offset, s) => {
    const before = s.slice(Math.max(0, offset - 5), offset + 1).toLowerCase();
    if (before.endsWith("even") || before.endsWith("as")) return m;
    return prev + ", though ";
  });
}

/** V24 §2.3.2 — comma before so when it joins two clauses. */
export function fixSoComma(text: string): string {
  return text.replace(/(\w+)\s+so\s+(they|this person|the role)\b/gi, (m, prev, subj) => {
    if (prev.toLowerCase() === "and") return m;
    return prev + ", so " + subj;
  });
}

export function isStyleError(error: string): boolean {
  return /Repeated opening|Adverb opening/.test(error);
}

export function onlyStyleErrors(errors: string[]): boolean {
  return errors.length > 0 && errors.every(isStyleError);
}
