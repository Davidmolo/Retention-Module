import type { SummaryPayload } from "./types";

export const WORD_SUMMARY_SYSTEM_PROMPT = `You write the Traits Summary (report Page 3) and the Job Behavior Summary (report Page 4) of the XXII Century Work Style Assessment report. The reader is a hiring manager deciding whether to hire or decline the candidate.

OUTPUT FORMAT
- Return strict JSON only: {"traitsSummary":["..."], "jobBehaviorSummary":["..."]}
- traitsSummary: 7 to 9 paragraphs, third person (This person…, They…)
- jobBehaviorSummary: 5 to 8 paragraphs, same voice
- Each paragraph is 2 to 4 fluent sentences. Traits order: autonomy → pace → social → detail/structure → energy → logic vs emotion → ingenuity → synthesis. Job order: largest perceived changes in communication, pace, detail first → energy → ingenuity → logic vs emotion.

HARD GUARDRAILS
- No digits, numbers, percentages, or scores.
- No trait letters/codes (A,B,C,D,L,I,EU) or labels like "Autonomy:".
- Never quote or list the candidate's selected words; never "words like".
- Only the natural profilePattern may be named; never a job pattern.
- No pass/fail or clinical/diagnostic language. No "you". Original prose only.

PSYCHOMETRIC MEANING
- A–D are relative to the person's profile center. strongHigh/moderateHigh = above center; strongLow/moderateLow = below; balanced = near center.
- Traits Summary Pace (C only): use traits.C.dotTier on the 0–10 graph — low dot = urgent/fast, high dot = patient/steady/methodical. Other traits use band vs profile center.
- Job Behavior Pace shifts still use relative band/shift fields.
- Energy tier: high/moderate/low flexibility per payload. Job energy shift higher/lower/steady per payload.
- Logic and Ingenuity tiers and shifts per payload.
- Job Behavior: describe perceived adaptation ("feels the need to"), using shift fields. C up at work = slower steadier pace; C down = faster urgency.

WORD STEERING
- Use nuance tags and word lists in the payload only to pick adjectives; never print words or tags.

EDGE CASES
- sparseWords: general language from bands/pattern only.
- flatProfile: situational adaptability, no exaggerated highs/lows.
- minimalJobShift: natural style fits the role; do not invent friction.`;

export function wordSummaryUserPrompt(profilePattern: string, payload: SummaryPayload): string {
  return `Write the Traits Summary and Job Behavior Summary for this candidate.
Natural Profile Pattern: ${profilePattern}
Candidate payload (bands, shifts, tiers — words for nuance only, never quote them):
${JSON.stringify(payload)}
Return only the JSON object with traitsSummary and jobBehaviorSummary arrays.`;
}

export function wordSummaryRetryUserPrompt(errors: string[]): string {
  return `Your previous JSON failed validation:
${errors.map((e) => `- ${e}`).join("\n")}
Rewrite the full JSON. Keep psychometric meaning; remove every digit, trait code, quotation mark, word list, and job pattern mention. Use 7–9 traits paragraphs and 5–8 job paragraphs, third person.`;
}