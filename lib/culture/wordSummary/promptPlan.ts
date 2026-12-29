import type { NarrativePlan, PlannedParagraph } from "./narrativePlan";

export const PLAN_SYSTEM_PROMPT = `You write two pages of a Work Style Assessment report for a hiring manager.
The server has already decided what each paragraph must say. Turn each planned
paragraph into natural, specific prose that sounds like an experienced manager
describing a person.

INPUT
You receive the candidate's natural Profile Pattern and two lists of planned
paragraphs: traitsSummary (how the person naturally operates) and
jobBehaviorSummary (how the person feels they need to behave at work).
Each item has an id, a meaning, and optional themes.

OUTPUT
Return JSON only. Write exactly one paragraph for each item, in the same order,
with the same id. Do not add, drop, merge, or reorder items.

CONTENT
1. Keep the meaning and its intensity exactly. Do not reverse, weaken, or
   exaggerate it.
2. Show intensity through the description itself, with words like "somewhat",
   "tends to", "strongly", or "considerably". Never add a sentence that rates
   how strong or mild something is.
3. If themes are given, show them as concrete behavior in your own words.
   Do not copy the theme phrase. If none are given, describe the meaning
   plainly and do not invent traits.
4. Each paragraph covers only its own topic.
5. The overall paragraph describes the person, not the profile. Any trade-off
   must agree with the other paragraphs on the same page. Do not introduce a
   new trait or change.
6. On jobBehaviorSummary, describe changes as what the person feels the role
   requires. Rotate the phrasing, for example "feels the role calls for",
   "sees the job as requiring", "senses pressure to", "expects to need",
   "believes they should". Do not use the same phrase more than twice.
7. Only name the natural Profile Pattern, and only in the overall paragraph
   of traitsSummary if it fits naturally.

STYLE
1. Write 2 or 3 sentences per paragraph, about 30 to 50 words, in the third person.
2. Write each page as one flowing description. Vary how paragraphs begin.
   Do not start more than two paragraphs on a page with the same words.
3. Each sentence must add something new. Do not end a paragraph by restating
   its first sentence. Stop after two sentences when there is nothing more to add.
4. Do not repeat the same descriptive word within a paragraph.
5. On traitsSummary, describe traits directly. Do not compare the person to
   their own baseline, rhythm, or usual style.
6. Use plain, everyday business English and check grammar.

NEVER USE
- Numbers, digits, scores, percentages, or trait letters.
- Scoring or instruction terms: band, tier, absolute level, registers, register,
  profile center, baseline, delta, synthesis, logic versus emotion, payload, theme.
- Quotation marks, lists of words, or phrases like "they selected".
- Any Job Pattern or role pattern.
- Pass/fail, hiring judgments, or clinical language.
- "You" or "your".`;

function stripForModel(p: PlannedParagraph) {
  const o: Record<string, unknown> = { id: p.id, meaning: p.meaning };
  if (p.themes?.length) o.themes = p.themes;
  return o;
}

export function planUserPrompt(plan: NarrativePlan): string {
  return `Profile Pattern: ${plan.profilePattern}

traitsSummary plan:
${JSON.stringify(plan.traitsSummary.map(stripForModel), null, 2)}

jobBehaviorSummary plan:
${JSON.stringify(plan.jobBehaviorSummary.map(stripForModel), null, 2)}

Keep each page under about 450 words total. Aim for 30–50 words per paragraph.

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

/** Retry only failed paragraph IDs (V12 §2.2). */
export function planPartialRetryPrompt(
  section: "traitsSummary" | "jobBehaviorSummary",
  items: PlannedParagraph[],
  rejected: { id: string; text: string }[],
  errors: string[],
): string {
  return `Rewrite ONLY these ${section} paragraphs. Return JSON with that section only, same ids and order:
${JSON.stringify(items.map(stripForModel), null, 2)}

Previous rejected text:
${JSON.stringify(rejected, null, 2)}

Errors:
${errors.map((e) => `- ${e}`).join("\n")}`;
}