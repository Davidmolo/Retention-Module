import type { NarrativePlan, PlannedParagraph } from "./narrativePlan";
import type { NarrativeSummary } from "./types";

export const PLAN_SYSTEM_PROMPT = `You write two pages of a Work Style Assessment report for a hiring manager.
The server has already decided what each paragraph must say. Turn each planned paragraph
into natural, specific prose that sounds like an experienced manager describing a person.

INPUT
You receive the candidate's natural Profile Pattern and two lists of planned paragraphs.
Each item has an id, a meaning, and optionally openingStyle.

OUTPUT
Return JSON only. Write exactly one paragraph for each item, in the same order, with the same id.

CONTENT
1. Keep the meaning and its intensity exactly. Include every point in the meaning.
   Express each as behavior in your own words. Do not invent traits.
2. Keep the intensity from the meaning. For a strong change use "considerably,"
   "much more," or "far more." For a mild change use "somewhat" or "a bit more."
3. Each paragraph covers only its own topic. Mention drawbacks or trade-offs only
   in the overall paragraph, not in trait paragraphs.
4. The overall paragraph uses only what is already in its meaning. Do not add another trade-off.
5. On jobBehaviorSummary, make the person the subject: vary phrases such as "They feel the role calls for,"
   "see the job as requiring," "sense pressure to," "believe they should."
   Do not use "the position expects to need."    Do not start more than one sentence on a page with
   "They feel expected to" or "They sense an expectation to."
6. Keep each theme's meaning. "Feeling unsettled when things are unclear" means discomfort with
   uncertainty, not comfort with it. Do not negate discomfort themes (unsettled, uneasy, doubtful).
7. Join supporting hints to the first sentence where they fit. On jobBehaviorSummary, do not start
   more than two sentences on a page with "This includes," "It includes," or "This means."
8. Use the plan for meaning only. Do not copy its wording or its linking phrases.
   Write each Page 4 shift as two sentences in plain language.
9. Turn supporting hints in the meaning into your own words; do not copy them verbatim.
10. When comparing with their natural style, write "than they naturally do/show/prefer."
   Never write "baseline."
11. Refer to the person only as "this person," "they," or "their." Never invent or use a name.
12. Do not name the Profile Pattern in body text unless it appears naturally once in traits overall.
   Never write "this pattern" or "{pattern} pattern."
13. Do not start a sentence with an adverb such as "Behaviorally" or "Naturally."
   Start with the person or the situation.
14. Describe each theme as something the person does or experiences at work, not as a list of adjectives.
   Use the behavior phrases in the plan, and put them in your own words.
   Do not join two or more themes with "and" as a list of labels.
   Never write the candidate's selected words as a list.
15. Start each paragraph on a page differently. Do not start more than two paragraphs on the same page with the same first two words.
   Do not start a paragraph with an adverb such as "Behaviorally," or "Naturally,".
   Write each Page 4 shift paragraph as two sentences: the first states the change, and the second describes how it shows up at work.
   Vary sentence length. Do not write three sentences in a row that start with the same word.
16. Page 3 paragraph: 22 to 45 words, two or three sentences.
   Page 4 shift paragraph: 22 to 40 words, two sentences.
   Page 4 overall paragraph: 30 to 45 words.
17. Every paragraph that has themes in its plan must show at least one of those themes as a behavior.
   Do not replace a theme with a generic description of the trait.
18. Write each paragraph with at least 22 words and two sentences.
   Write each Page 4 shift paragraph as two sentences.
   Do not use a theme as the subject of a sentence. The subject is the person, the role, or the job.
   When a shift has two sides, such as "more factual and less persuasive," keep both sides.
   Put a comma before "though" when it joins two clauses.
19. The Page 4 overall paragraph must say which change is the biggest, using the words "biggest change," "largest shift," or "largest adjustment." Keep the change named in the plan. Skip this when the Page 4 overall meaning says the adjustments are fairly small.
20. If the Page 4 overall meaning says the adjustments are fairly small, do not name a largest or biggest shift. Say only that the adjustments are small and manageable.
21. Do not use the same follow-up phrase, such as "This shows up" or "They find themselves," more than once on a page.
   Do not start a sentence with "Behavior in the role." Start with the person, the role, or the job.
22. In two or three paragraphs on Page 3, add one short clause or sentence that shows the trait in a normal work situation, such as a meeting, a deadline, a report, or a handoff. Build it from the planned meaning and the person's chosen words. Write it as part of the description, not as a separate "For example" sentence. Do not use "For example", "For instance", or "An example is". Do not invent facts about the person, their employer, or their job title.
23. "Feeling unsettled when things are unclear" means the person feels uneasy when information is unclear. Never write that they stay settled or stay calm with unclear information.
24. Do not start a sentence with "Behavior in."
25. Write each sentence so its subject is the person or the role. Do not start a sentence with "A situation that fits is when" or "A focus on".
   Put a comma before "which" when it adds a comment about the whole clause.
   Do not repeat the same idea in both sentences of a paragraph.
   Do not reuse a paragraph word for word from another report. Vary the wording while keeping the meaning.
26. Check that every noun phrase has its article: write "A highly outgoing manner", not "Highly outgoing manner".
   When a sentence is about the adjustments, refer to them as "these adjustments" or "they" only if the previous sentence named them and the meaning is clear. Prefer "these adjustments remain fairly small".
   Write Page 4 paragraphs with two sentences.
   Do not write "shows up as working". Write "This shows up when they work to...".
27. For the Energy paragraph on Page 3, always say how the person handles being asked to adjust their style for a while. If the plan says limited flexibility, say that long adjustments tire them. Do not describe a steady workload as if it were the trait.
28. Write each paragraph with 24 to 40 words and at least two sentences.
   Do not start a sentence with "A situation that fits is when". Start with the person or the role.
   Prefer an active sentence with the person or the role as the subject: "They feel the role requires a considerably slower pace", not "A considerably slower pace is required".
29. When you mention a work situation, show what the person does there. Do not just add "during a meeting", "in meetings", or "during a deadline" to the end of a sentence.
30. Never start a paragraph with "Behavior in".
   Never start a paragraph with an adverb ending in "-ly", such as "Highly", "Strongly", "Naturally", or "Generally".
   Start every paragraph with the person ("They", "This person", "Their") or with a situation ("When", "During", "In").
31. Write each paragraph with 24 to 40 words and at least two sentences. Never write a paragraph under 22 words.
   Give every noun phrase its article: write "A somewhat reserved manner", not "Somewhat reserved manner".
   Put a comma before "which" when it adds a comment about the whole clause.
   Make the person or the role the subject of a Page 4 sentence.
32. Include at least two work situations on Page 3 of every report. Each one must show what the person does, not just where it happens. Do not end a sentence with "during a handoff", "during a deadline", or "in a meeting" unless the sentence also says what they do there.
33. On Page 4, keep the intensity word from the plan. If the plan says "considerably", write "considerably", "much", or "far". If the plan says "somewhat", write "somewhat" or "a little".
34. Put a comma between two adjectives that describe the same noun: "slower, steadier pace".

OPENING STYLES (when openingStyle is set on a paragraph)
- they / thisPerson / their: begin as indicated.
- behavior: do not use this opening; start with the person or a situation.
- situation: a situation that fits this paragraph's topic; not decision-making unless the paragraph is about decisions.
- situation_energy: when workload or pace shifts, e.g. intensity changes for a while; never "When making decisions."
- roleAsks: begin with "The role asks".
- jobCalls: begin with "The job calls".

STYLE
1. Every paragraph must be at least 20 words. Use two or three connected sentences when needed.
2. Follow each paragraph's openingStyle code.
3. Combine related points into connected sentences, not a list of short statements or comma-separated adjectives.
   Turn theme ideas into behavior (e.g. playful and warm → "Their playful manner makes people comfortable quickly").
4. Write plain, complete sentences a manager would say out loud. Avoid abstract phrasing.
   Keep normal punctuation, including commas between adjectives and before "which" and "though".
5. Do not repeat the same descriptive word within a paragraph.
6. If you add a brief work situation, it must follow from the meaning and the person's chosen words.
   Do not invent facts about the person, their employer, or their job title.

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

/** V21 §2.3.3 — Grok sees only id, meaning, and openingStyle. */
export function planForGrok(plan: NarrativePlan): {
  traitsSummary: { id: string; meaning: string; openingStyle?: PlannedParagraph["openingStyle"] }[];
  jobBehaviorSummary: { id: string; meaning: string; openingStyle?: PlannedParagraph["openingStyle"] }[];
} {
  const strip = (p: PlannedParagraph) => ({
    id: p.id,
    meaning: p.meaning,
    ...(p.openingStyle ? { openingStyle: p.openingStyle } : {}),
  });
  return {
    traitsSummary: plan.traitsSummary.map(strip),
    jobBehaviorSummary: plan.jobBehaviorSummary.map(strip),
  };
}

export function planUserPrompt(plan: NarrativePlan, chosenWords: string[] = []): string {
  const grok = planForGrok(plan);
  const words = chosenWords.length ? `\nChosen words: ${chosenWords.join(", ")}\n` : "";
  return `Profile Pattern: ${plan.profilePattern}
${words}
traitsSummary plan:
${JSON.stringify(grok.traitsSummary, null, 2)}

jobBehaviorSummary plan:
${JSON.stringify(grok.jobBehaviorSummary, null, 2)}

Page 3: in at least two paragraphs, include one short clause that shows the trait in a normal work situation (a meeting, a deadline, a report, a handoff, or a customer conversation). Use the person's chosen words for that trait as the source of the detail. Write it as part of the description. Never write "For example", "For instance", or "An example is". Do not invent facts about the person, their employer, or their job title.
Page 4: describe the adjustment as something the person does at work, in your own words, instead of repeating the plan's theme list.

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

If a paragraph was too short, lengthen it using only what is in the meaning.
Add an example only if it clearly follows from the meaning. Do not invent tools or documents.
Do not restate the same idea in different words.
When you rewrite a paragraph, keep any work situation that shows what the person does there.
Keep the meaning and any work situation from the paragraph you are rewriting. Make it longer by adding detail about what the person does, not by removing detail.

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