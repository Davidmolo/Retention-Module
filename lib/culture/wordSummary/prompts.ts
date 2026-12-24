import type { SummaryPayload } from "./types";

function section2Words(s1: string[], added: string[], dropped: string[]): string[] {
  const drop = new Set(dropped.map((w) => w.trim().toLowerCase()));
  const kept = s1.filter((w) => !drop.has(w.trim().toLowerCase()));
  return [...kept, ...added];
}

/** Section 1/2 word rolls-ups from `buildSummaryPayload` (steering only — never quote in output). */
export function sectionWordsForPrompt(payload: SummaryPayload): {
  section1: Record<string, string[]>;
  section2: Record<string, string[]>;
} {
  const section1: Record<string, string[]> = {};
  const section2: Record<string, string[]> = {};
  for (const t of ["A", "B", "C", "D"] as const) {
    section1[t] = payload.traits[t].s1Words;
    section2[t] = payload.traits[t].s2Words;
  }
  section1.L = payload.logic.s1Words;
  section1.I = payload.ingenuity.s1Words;
  section1.X = payload.unscored.s1;
  section2.L = section2Words(payload.logic.s1Words, payload.logic.s2Added, payload.logic.s2Dropped);
  section2.I = section2Words(
    payload.ingenuity.s1Words,
    payload.ingenuity.s2Added,
    payload.ingenuity.s2Dropped,
  );
  section2.X = section2Words(payload.unscored.s1, payload.unscored.s2Added, payload.unscored.s2Dropped);
  return { section1, section2 };
}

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
  const { section1, section2 } = sectionWordsForPrompt(payload);
  return `Write the Traits Summary and Job Behavior Summary for this candidate.
Natural Profile Pattern: ${profilePattern}
Section 1 — candidate selected words (natural style; nuance only, never quote or list):
${JSON.stringify(section1)}
Section 2 — candidate selected words (job context; nuance only, never quote or list):
${JSON.stringify(section2)}
Psychometric payload (bands, shifts, tiers, nuance tags):
${JSON.stringify(payload)}
Return only the JSON object with traitsSummary and jobBehaviorSummary arrays.`;
}

export function wordSummaryRetryUserPrompt(errors: string[]): string {
  return `Your previous JSON failed validation:
${errors.map((e) => `- ${e}`).join("\n")}
Rewrite the full JSON. Keep psychometric meaning; remove every digit, trait code, quotation mark, word list, and job pattern mention. Use 7–9 traits paragraphs and 5–8 job paragraphs, third person.`;
}