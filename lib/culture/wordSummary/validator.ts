import { buildPsychometricGuide } from "./shiftFacts";
import type { NarrativeSummary, SummaryPayload, SurveyResult } from "./types";
import { validateNarrativePsychometrics } from "./validatePsychometrics";

export type ValidationResult = { ok: boolean; errors: string[] };

const CHECKS: { name: string; re: RegExp }[] = [
  { name: "contains a digit", re: /\d/ },
  { name: "contains a spelled-out score or percentage", re: /\b(percent|per cent|scores?|scored|scoring)\b/i },
  { name: "trait-code prefix", re: /(^|[\s(])(A|B|C|D|L|I|EU)\s*[·:\-–—]/ },
  { name: "scale code named", re: /\bEnergy Units\b|\bEU\b|\btrait [ABCDLI]\b/ },
  { name: "quoted text or word list", re: /["""]/ },
  {
    name: "word-list phrasing",
    re: /\b(words? (like|such as)|descriptors?|selected|selecting|selections?|checked|ticked)\b/i,
  },
  { name: "mentions a Job Pattern", re: /\b(job|role|work) pattern\b/i },
  {
    name: "pass/fail or diagnostic language",
    re: /\b(pass|passed|passing|fail|failed|failing|diagnos\w*|disorder|abnormal)\b/i,
  },
  { name: "contains a recipient line", re: /prepared\s+for/i },
  { name: "addresses the reader directly", re: /\b(you|your|yours)\b/i },
  {
    name: "chart or psychometric jargon",
    re: /\b(profile center|overall profile center|relative to their.{0,30}profile|logic tier|lower logic tier|\bbaseline\b|\bcenter[- ]relative)\b/i,
  },
  {
    name: "self-comparison filler",
    re: /\b(typical rhythm|usual style|usual manner|usual habit|close to their usual|than their typical|compared to their (usual|typical)|their own usual)\b/i,
  },
  {
    name: "scoring or instruction jargon",
    re: /\b(tendencies register|registers? (at|lower|higher)|absolute level|in a lower band|in a higher band|\bband overall|logic versus emotion|synthesis shows|\bsynthesis\b|energy levels sit|trait arrow|psychometric)\b/i,
  },
];

function sentenceCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const parts = trimmed.split(/(?<=[.!?])\s+/).filter((s) => s.replace(/[^\w]/g, "").length > 2);
  return Math.max(parts.length, 1);
}

export function validateNarrativeSummary(o: unknown): ValidationResult {
  const errors: string[] = [];
  const s = o as Partial<NarrativeSummary> | null;
  if (!s || !Array.isArray(s.traitsSummary) || !Array.isArray(s.jobBehaviorSummary)) {
    return { ok: false, errors: ["Output must be an object with traitsSummary and jobBehaviorSummary arrays."] };
  }
  const t = s.traitsSummary;
  const j = s.jobBehaviorSummary;
  if (t.length < 7 || t.length > 9) errors.push(`traitsSummary must have 7 to 9 paragraphs (got ${t.length}).`);
  if (j.length < 5 || j.length > 8) errors.push(`jobBehaviorSummary must have 5 to 8 paragraphs (got ${j.length}).`);

  const scan = (label: string, paras: unknown[]) =>
    paras.forEach((p, i) => {
      if (typeof p !== "string" || p.trim().split(/\s+/).length < 12) {
        errors.push(`${label}[${i}] is empty or too short.`);
        return;
      }
      const sentences = sentenceCount(p);
      if (sentences < 2 || sentences > 4) {
        errors.push(`${label}[${i}] must be 2 to 4 sentences (got ${sentences}).`);
      }
      for (const c of CHECKS) if (c.re.test(p)) errors.push(`${label}[${i}] ${c.name}.`);
    });
  scan("traitsSummary", t);
  scan("jobBehaviorSummary", j);
  return { ok: errors.length === 0, errors };
}

export function validateNarrativeForSurvey(
  summary: NarrativeSummary,
  payload: SummaryPayload,
  survey: SurveyResult,
): ValidationResult {
  const base = validateNarrativeSummary(summary);
  const guide = buildPsychometricGuide(survey);
  const psych = validateNarrativePsychometrics(summary, guide, payload);
  return {
    ok: base.ok && psych.ok,
    errors: [...base.errors, ...psych.errors],
  };
}