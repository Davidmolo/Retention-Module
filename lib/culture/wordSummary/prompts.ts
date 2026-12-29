import type { PsychometricGuide } from "./shiftFacts";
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
- Each paragraph is 2 to 4 fluent sentences. Traits order: autonomy → pace → social → detail/structure → energy → decisions and empathy → ingenuity → brief overall picture. Job order: largest perceived job shifts first (communication, pace, detail) → energy → ingenuity → decisions at work.

HARD GUARDRAILS
- No digits, numbers, percentages, or scores.
- No trait letters/codes (A,B,C,D,L,I,EU) or labels like "Autonomy:".
- Never quote or list the candidate's selected words; never say they "selected" words.
- Only the natural profilePattern may be named; never a job pattern.
- No pass/fail or clinical/diagnostic language. No "you". Original prose only.

PAGE 3 (natural style) — center-relative positions
- For Autonomy, Social Ability, Pace, and Detail/Structure: each trait score minus that person's Section 1 profile center (A–D average).
- Positive centerRelativeDelta = higher vs their own center; negative = lower vs their own center.
- Pace (C): positive delta = steadier, more patient, methodical natural tempo; negative delta = quicker, more urgent natural tempo. Never invert this.
- Describe natural style using page3CenterRelative directions; never say "profile center," "baseline," or "tier" in the report text.
- Logic (L) on Page 3: high = objective, fact-led, emotionally reserved in decisions; low = feeling-led, sensitive to people (never "balanced"); moderate = balanced blend of logic and empathy.
- Ingenuity (I) uses absolute level from zero.

PAGE 4 (job behavior) — center-relative shifts for A–D
- Job shift delta = (Section2 trait − Section2 center) − (Section1 trait − Section1 center). Logic and Ingenuity use raw Section2 minus Section1 (from zero).
- Only describe a perceived job shift when mentionInJobSummary is true (|delta| ≥ about 0.75). Ignore smaller shifts entirely.
- Use the provided direction verbatim in meaning:
  - Autonomy down → holding back / stepping further back into a supportive, cooperative role.
  - Autonomy up → more assertive, self-directed, taking initiative at work.
  - Social down → more factual, less persuasive communication at work.
  - Social up → more outgoing and persuasive at work.
  - Pace up (relative) → slower, steadier, more methodical job pace.
  - Pace down → faster, more urgent job pace.
  - Detail up → more structure, accuracy, procedure at work.
  - Detail down → less emphasis on detail/rules; more flexibility and big-picture focus.
- Do not invent shifts that are not marked mentionInJobSummary.
- Logic at work: only when page4JobShifts.L mentionInJobSummary is true — if Logic drops, they feel the need for more emotion and sensitivity; if Logic rises, more detachment and objectivity. If Logic did not shift, say nothing about Logic on Page 4.
- Every shift with mentionInJobSummary true must appear in jobBehaviorSummary (including Autonomy).

PROSE STYLE
- Write how the person behaves in plain hiring-manager language. Never use instruction or scoring terms: band, tier, register, absolute level, "Logic versus emotion," or "synthesis."
- Each paragraph should weave in nuance from that section's chosen words (warmth, drive, calm, precision, etc.) while staying consistent with scores. Do not quote or list words.

WORD STEERING
- Section 1 and Section 2 words add nuance only when they agree with the score direction; never let a word contradict Pace, Social, or Logic level.
- Write about the person directly (e.g. "prefers a quick pace," "shows a balanced drive to take charge"). Never compare them to "usual style," "typical rhythm," "profile center," "baseline," or "tier."
- The final traits paragraph is a concrete overall picture for hiring — not filler about synthesizing information.

EDGE CASES
- sparseWords: general language from bands/pattern only.
- flatProfile: situational adaptability, no exaggerated highs/lows.
- minimalJobShift: natural style fits the role; do not invent friction.`;

export function wordSummaryUserPrompt(
  profilePattern: string,
  payload: SummaryPayload,
  guide: PsychometricGuide,
): string {
  const { section1, section2 } = sectionWordsForPrompt(payload);
  return `Write the Traits Summary and Job Behavior Summary for this candidate.
Natural Profile Pattern: ${profilePattern}

AUTHORITATIVE PSYCHOMETRICS (follow exactly; do not contradict):
${JSON.stringify({
  page3CenterRelative: guide.page3CenterRelative,
  page4JobShifts: guide.page4JobShifts,
})}

Section 1 — candidate words (natural style; nuance only, never quote or list):
${JSON.stringify(section1)}
Section 2 — candidate words (job context; nuance only, never quote or list):
${JSON.stringify(section2)}

Nuance tags and bands (steering only):
${JSON.stringify({
  profilePattern: payload.profilePattern,
  flatProfile: payload.flatProfile,
  sparseWords: payload.sparseWords,
  minimalJobShift: payload.minimalJobShift,
  traits: Object.fromEntries(
    (["A", "B", "C", "D"] as const).map((t) => [
      t,
      {
        band: payload.traits[t].band,
        nuance: payload.traits[t].nuance,
        dotTier: payload.traits[t].dotTier,
      },
    ]),
  ),
  logic: { tier: payload.logic.tier, shift: payload.logic.shift },
  ingenuity: { tier: payload.ingenuity.tier, shift: payload.ingenuity.shift },
  energy: payload.energy,
})}

Return only the JSON object with traitsSummary and jobBehaviorSummary arrays.`;
}

export function wordSummaryRetryUserPrompt(errors: string[]): string {
  return `Your previous JSON failed validation:
${errors.map((e) => `- ${e}`).join("\n")}
Rewrite the full JSON. Fix every psychometric direction error on Page 3 Pace and Page 4 job shifts. Remove invented shifts below threshold. Keep number-free third-person prose; never quote selected words. Use 7–9 traits paragraphs and 5–8 job paragraphs.`;
}