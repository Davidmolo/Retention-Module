/** V15 §2 / V20 §3.3 — style codes only; no example phrases Grok can copy. */
export type OpeningStyle =
  | "they"
  | "thisPerson"
  | "their"
  | "behavior"
  | "situation"
  | "situation_energy"
  | "roleAsks"
  | "jobCalls";

const PAGE3_ROTATION: OpeningStyle[] = ["they", "their", "behavior", "situation", "thisPerson"];
const PAGE4_ROTATION: OpeningStyle[] = [
  "they",
  "their",
  "behavior",
  "situation",
  "thisPerson",
  "roleAsks",
  "jobCalls",
];

const MAX_SAME_STYLE = 2;

export function openingStyleForParagraph(index: number, paragraphId: string): OpeningStyle {
  if (paragraphId === "energy") return "situation_energy";
  return PAGE3_ROTATION[index % PAGE3_ROTATION.length];
}

/** V20 §3.3 — at most two paragraphs per page share an openingStyle. */
export function assignOpeningStyles(
  paras: { id: string; openingStyle?: OpeningStyle }[],
  page: 3 | 4,
): void {
  const counts = new Map<OpeningStyle, number>();
  const rotation = page === 4 ? PAGE4_ROTATION : PAGE3_ROTATION;
  let rot = 0;
  for (const p of paras) {
    if (page === 3 && p.id === "energy") {
      p.openingStyle = "situation_energy";
      continue;
    }
    let style = rotation[rot % rotation.length];
    rot += 1;
    if (
      page === 4 &&
      (style === "they" || style === "thisPerson") &&
      (counts.get(style) ?? 0) >= MAX_SAME_STYLE
    ) {
      style = (counts.get("roleAsks") ?? 0) < MAX_SAME_STYLE ? "roleAsks" : "jobCalls";
    }
    let guard = 0;
    while ((counts.get(style) ?? 0) >= MAX_SAME_STYLE && guard < rotation.length) {
      style = rotation[rot % rotation.length];
      rot += 1;
      guard += 1;
    }
    counts.set(style, (counts.get(style) ?? 0) + 1);
    p.openingStyle = style;
  }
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
  roleAsks: 'Begin with "The role asks".',
  jobCalls: 'Begin with "The job calls".',
};
