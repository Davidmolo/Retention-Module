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
  const t = text.trim();
  if (/^behaviorally\b/i.test(t)) return true;
  return /^[A-Za-z]+ly,/.test(t);
}

export function isStyleError(error: string): boolean {
  return /Repeated opening|Adverb opening/.test(error);
}

export function onlyStyleErrors(errors: string[]): boolean {
  return errors.length > 0 && errors.every(isStyleError);
}
