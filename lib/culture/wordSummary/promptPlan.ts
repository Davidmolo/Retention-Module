import type { NarrativePlan, PlannedParagraph } from "./narrativePlan";

export const PLAN_SYSTEM_PROMPT = `You write two pages of a Work Style Assessment report for a hiring manager.
The server has already decided what each paragraph must say. Your job is to
turn each planned paragraph into natural, specific prose.

INPUT
You receive the candidate's natural Profile Pattern and two lists of planned
paragraphs: traitsSummary (how the person naturally operates) and
jobBehaviorSummary (how the person feels they need to behave at work).
Each item has an id, a meaning, a strength, and optional themes and exampleWords.

OUTPUT
Return JSON only. Write exactly one paragraph for each item, in the same order,
with the same id. Do not add, drop, merge, or reorder items.

CONTENT
1. Keep the meaning exactly. Never reverse, weaken, or exaggerate it.
2. Use strength to set intensity. "strong" is a clear, defining quality.
   "moderate" is a noticeable preference. "mild" is a small change.
3. If themes are given, show them as concrete behavior in that paragraph.
   If none are given, describe the meaning plainly and do not invent traits.
4. Each paragraph covers only its own topic. The overall paragraph may only
   draw on the other paragraphs on the same page.
5. On jobBehaviorSummary, describe changes as what the person feels the role
   requires ("feels the role calls for", "believes they need to").
6. Only name the natural Profile Pattern, and only in the overall paragraph
   of traitsSummary if it fits naturally.

STYLE
1. Write 2 to 4 sentences per paragraph, about 35 to 50 words, in the third person.
2. Start with the person and what they do.
3. Describe traits directly. Do not compare the person to their own baseline,
   rhythm, or usual style on traitsSummary.
4. Vary sentence openings.
5. Use plain, everyday business English.

NEVER USE
- Numbers, digits, scores, percentages, or trait letters.
- Scoring or instruction terms: band, tier, absolute level, register,
  profile center, baseline, delta, shift value, synthesis, logic versus emotion,
  moderate degree, pronounced level, payload, theme.
- Quotation marks, lists of words, or phrases like "they selected".
- Any Job Pattern or role pattern.
- Pass/fail, good/bad hiring judgments, or clinical language.
- "You" or "your".`;

function stripForModel(p: PlannedParagraph) {
  const o: Record<string, unknown> = { id: p.id, meaning: p.meaning };
  if (p.strength) o.strength = p.strength;
  if (p.themes?.length) o.themes = p.themes;
  if (p.exampleWords?.length) o.exampleWords = p.exampleWords;
  if (p.naturalMeaning) o.naturalMeaning = p.naturalMeaning;
  return o;
}

export function planUserPrompt(plan: NarrativePlan): string {
  return `Profile Pattern: ${plan.profilePattern}

traitsSummary plan:
${JSON.stringify(plan.traitsSummary.map(stripForModel), null, 2)}

jobBehaviorSummary plan:
${JSON.stringify(plan.jobBehaviorSummary.map(stripForModel), null, 2)}

Keep each page under about 420 words total. Aim for 35–50 words per paragraph.

Return JSON:
{"traitsSummary":[{"id":"...","text":"..."}],"jobBehaviorSummary":[{"id":"...","text":"..."}]}`;
}

export function planRetryUserPrompt(errors: string[], rejectedJson: string): string {
  return `Fix only the paragraphs that failed validation. Keep every id and order.

Validation errors:
${errors.map((e) => `- ${e}`).join("\n")}

Rejected output:
${rejectedJson}`;
}