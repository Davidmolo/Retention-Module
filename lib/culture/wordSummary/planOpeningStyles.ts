/** V15 §2 — style codes only; no example phrases Grok can copy. */
export type OpeningStyle =
  | "they"
  | "thisPerson"
  | "their"
  | "behavior"
  | "situation"
  | "situation_energy";

const ROTATION: OpeningStyle[] = ["they", "their", "behavior", "situation", "thisPerson", "behavior"];

export function openingStyleForParagraph(index: number, paragraphId: string): OpeningStyle {
  if (paragraphId === "energy") return "situation_energy";
  return ROTATION[index % ROTATION.length];
}

export const OPENING_STYLE_PROMPT: Record<OpeningStyle, string> = {
  they: "Begin with They.",
  thisPerson: "Begin with This person.",
  their: "Begin with Their.",
  behavior:
    'openingStyle "behavior": begin with a short description of this paragraph\'s own trait from its meaning (e.g. for Detail big-picture, "Big-picture and flexible, they…"). Never borrow wording from another trait. Do not call them reserved unless this paragraph is about low Social.',
  situation:
    'openingStyle "situation": begin with a situation that fits this paragraph\'s topic. Do not use decision-making unless the paragraph is about decisions.',
  situation_energy:
    'openingStyle "situation": begin with when workload or pace changes, e.g. "When work intensity shifts for a while, they…". Do not use "When making decisions."',
};