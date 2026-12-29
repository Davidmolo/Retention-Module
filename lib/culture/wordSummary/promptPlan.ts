import type { NarrativePlan, PlannedParagraph } from "./narrativePlan";
import type { NarrativeSummary } from "./types";

export const PLAN_SYSTEM_PROMPT = `You write two pages of a Work Style Assessment report for a hiring manager.
The server has already decided what each paragraph must say. Turn each planned paragraph
into natural, specific prose that sounds like an experienced manager describing a person.

INPUT
You receive the candidate's natural Profile Pattern and two lists of planned paragraphs.
Each item has an id and a meaning (themes are already folded into the meaning).

OUTPUT
Return JSON only. Write exactly one paragraph for each item, in the same order, with the same id.

CONTENT
1. Keep the meaning and its intensity exactly. Include every point in the meaning.
   Express each as behavior in your own words. Do not invent traits.
2. Show intensity through the description itself. Never add a sentence that rates
   how strong or mild something is.
3. Each paragraph covers only its own topic. The overall paragraph uses only the
   three parts already in its meaning (environment, strength, trade-off). Do not
   add another trade-off.
4. On jobBehaviorSummary, make the person the subject: "They feel the role calls for,"
   "sees the job as requiring," "senses pressure to," "believes they should."
   Do not use "the position expects to need." Rotate phrasing; none more than twice.
5. When comparing with their natural style, write "than they naturally do/show/prefer."
   Never write "baseline."
6. Refer to the person only as "this person," "they," or "their." Never invent or use a name.
7. Only name the Profile Pattern in the traitsSummary overall paragraph if it fits naturally.

STYLE
1. Write two or three full sentences per paragraph, about 30 to 50 words, third person.
2. Vary how paragraphs begin; no more than two on a page may start with the same words.
3. Write plain, complete sentences a manager would say out loud. Avoid abstract phrasing.
4. Do not repeat the same descriptive word within a paragraph.

EXAMPLE (tone only)
Before: "The person believes the role calls for a more outgoing approach..."
Better: "At work, they feel they need to be considerably more outgoing and persuasive.
They sense pressure to be friendly and approachable so they can win people over."

NEVER USE
- Numbers, digits, scores, percentages, or trait letters.
- band, tier, absolute level, registers, register, profile center, baseline, delta, synthesis, payload, theme.
- Quotation marks, lists of words, or "they selected".
- Any Job Pattern or role pattern.
- Pass/fail, hiring judgments, or clinical language.
- "You" or "your".`;

export function planUserPrompt(plan: NarrativePlan): string {
  const strip = (p: { id: string; meaning: string }) => ({ id: p.id, meaning: p.meaning });
  return `Profile Pattern: ${plan.profilePattern}

traitsSummary plan:
${JSON.stringify(plan.traitsSummary.map(strip), null, 2)}

jobBehaviorSummary plan:
${JSON.stringify(plan.jobBehaviorSummary.map(strip), null, 2)}

Keep each page under about 450 words. Return:
{"traitsSummary":[{"id":"...","text":"..."}],"jobBehaviorSummary":[{"id":"...","text":"..."}]}`;
}

export function planRetryUserPrompt(errors: string[], rejectedJson: string): string {
  return `Fix only the paragraphs that failed validation. Keep every id and order. Do not change passing paragraphs.

Validation errors:
${errors.map((e) => `- ${e}`).join("\n")}

Rejected output:
${rejectedJson}`;
}

export function planLockedRetryPrompt(
  plan: NarrativePlan,
  current: NarrativeSummary,
  failedErrors: string[],
): string {
  const failedIds = new Set(
    failedErrors
      .map((e) => {
        const m = e.match(/^(traitsSummary|jobBehaviorSummary)\[(\w+)\]/);
        return m ? `${m[1]}:${m[2]}` : null;
      })
      .filter(Boolean) as string[],
  );
  const rewriteTraits = plan.traitsSummary.filter((p) => failedIds.has(`traitsSummary:${p.id}`));
  const rewriteJob = plan.jobBehaviorSummary.filter((p) => failedIds.has(`jobBehaviorSummary:${p.id}`));
  return `Rewrite ONLY the paragraphs listed under "Rewrite". Keep every other paragraph EXACTLY as in "Keep".

Keep traitsSummary:
${JSON.stringify(
  plan.traitsSummary
    .filter((p) => !failedIds.has(`traitsSummary:${p.id}`))
    .map((p) => ({
      id: p.id,
      text: current.traitsSummary[plan.traitsSummary.findIndex((x) => x.id === p.id)],
    })),
  null,
  2,
)}

Keep jobBehaviorSummary:
${JSON.stringify(
  plan.jobBehaviorSummary
    .filter((p) => !failedIds.has(`jobBehaviorSummary:${p.id}`))
    .map((p) => ({
      id: p.id,
      text: current.jobBehaviorSummary[plan.jobBehaviorSummary.findIndex((x) => x.id === p.id)],
    })),
  null,
  2,
)}

Rewrite traitsSummary:
${JSON.stringify(rewriteTraits.map((p) => ({ id: p.id, meaning: p.meaning })), null, 2)}

Rewrite jobBehaviorSummary:
${JSON.stringify(rewriteJob.map((p) => ({ id: p.id, meaning: p.meaning })), null, 2)}

Errors to fix:
${failedErrors.map((e) => `- ${e}`).join("\n")}

Return the FULL JSON for both sections.`;
}

export function planPartialRetryPrompt(
  section: "traitsSummary" | "jobBehaviorSummary",
  items: PlannedParagraph[],
  rejected: { id: string; text: string }[],
  errors: string[],
): string {
  const strip = (p: PlannedParagraph) => ({ id: p.id, meaning: p.meaning });
  return `Rewrite ONLY these ${section} paragraphs. Return JSON with that section only:
${JSON.stringify(items.map(strip), null, 2)}

Previous:
${JSON.stringify(rejected, null, 2)}

Errors:
${errors.map((e) => `- ${e}`).join("\n")}`;
}