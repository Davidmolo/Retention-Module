import type { NarrativePlan } from "./narrativePlan";
import { buildPsychometricGuide } from "./shiftFacts";
import type { NarrativeSummary, SummaryPayload, SurveyResult } from "./types";
import { validateNarrativePsychometrics } from "./validatePsychometrics";

export type ValidationResult = { ok: boolean; errors: string[] };

const CHECKS: { name: string; re: RegExp }[] = [
  { name: "contains a digit", re: /\d/ },
  {
    name: "contains a spelled-out score or percentage",
    re: /\b(percent|per cent|scores? of|scored (high|low)|scoring)\b/i,
  },
  { name: "trait-code prefix", re: /(^|[\s(])(A|B|C|D|L|I|EU)\s*[·:\-–—]/ },
  { name: "scale code named", re: /\bEnergy Units\b|\bEU\b|\btrait [ABCDLI]\b/ },
  { name: "quoted text or word list", re: /["""]/ },
  {
    name: "word-list phrasing",
    re: /\b(words? (like|such as)|descriptors?|they selected|selected words|selecting|selections?|checked (off|boxes?)|they checked|ticked)\b/i,
  },
  { name: "mentions a Job Pattern", re: /\b(job|role|work) pattern\b/i },
  {
    name: "pass/fail or diagnostic language",
    re: /\b(pass\/fail|passed the (test|survey|assessment)|failed the (test|survey|assessment)|diagnos\w*|disorder|abnormal)\b/i,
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
    re: /\b(\bband\b|\btier\b|absolute level|profile center|\bbaseline\b|registers? (at|lower|higher)|\bsynthesis\b|logic (vs\.?|versus) emotion|trait arrow|psychometric|payload|pronounced level|moderate degree)\b/i,
  },
];

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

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

export function validateNarrativeForPlan(
  summary: NarrativeSummary,
  plan: NarrativePlan,
  payload: SummaryPayload,
  survey: SurveyResult,
): ValidationResult {
  const errors: string[] = [];
  const traitIds = plan.traitsSummary.map((p) => p.id);
  const jobIds = plan.jobBehaviorSummary.map((p) => p.id);

  if (summary.traitsSummary.length !== traitIds.length) {
    errors.push(`traitsSummary must have ${traitIds.length} paragraphs (got ${summary.traitsSummary.length}).`);
  }
  if (summary.jobBehaviorSummary.length !== jobIds.length) {
    errors.push(`jobBehaviorSummary must have ${jobIds.length} paragraphs (got ${summary.jobBehaviorSummary.length}).`);
  }

  const scanPlan = (label: string, paras: string[]) => {
    paras.forEach((p, i) => {
      if (typeof p !== "string" || wordCount(p) < 25) {
        errors.push(`${label}[${i}] is empty or under 25 words.`);
        return;
      }
      if (wordCount(p) > 80) {
        errors.push(`${label}[${i}] exceeds 80 words.`);
      }
      const sentences = sentenceCount(p);
      if (sentences < 2 || sentences > 4) {
        errors.push(`${label}[${i}] must be 2 to 4 sentences (got ${sentences}).`);
      }
      for (const c of CHECKS) if (c.re.test(p)) errors.push(`${label}[${i}] ${c.name}.`);
    });
  };
  scanPlan("traitsSummary", summary.traitsSummary);
  scanPlan("jobBehaviorSummary", summary.jobBehaviorSummary);

  const traitsWords = summary.traitsSummary.reduce((n, p) => n + wordCount(p), 0);
  const jobWords = summary.jobBehaviorSummary.reduce((n, p) => n + wordCount(p), 0);
  if (traitsWords > 420) errors.push(`traitsSummary page exceeds ~420 words (${traitsWords}).`);
  if (jobWords > 420) errors.push(`jobBehaviorSummary page exceeds ~420 words (${jobWords}).`);

  errors.push(...validatePlanDirections(summary, plan, survey));
  errors.push(...validateJobShiftDirections(summary, plan));

  if (process.env.CULTURE_NARRATIVE_LEGACY_PSYCH_CHECK === "1") {
    const guide = buildPsychometricGuide(survey);
    const psych = validateNarrativePsychometrics(summary, guide, payload);
    errors.push(...psych.errors);
  }

  return { ok: errors.length === 0, errors };
}

function validatePlanDirections(
  summary: NarrativeSummary,
  plan: NarrativePlan,
  survey: SurveyResult,
): string[] {
  const errors: string[] = [];
  const logicPara = summary.traitsSummary[plan.traitsSummary.findIndex((p) => p.id === "logic")];
  if (logicPara) {
    const tier = survey.s1.L <= 3 ? "low" : survey.s1.L >= 7 ? "high" : "moderate";
    if (tier === "low" && /\b(balanced|objective|fact-led|detached)\b/i.test(logicPara)) {
      errors.push("traitsSummary logic: low Logic must not be called balanced or objective.");
    }
    if (tier === "high" && /\b(feeling-led|empathy-led|sensitive to people)\b/i.test(logicPara)) {
      errors.push("traitsSummary logic: high Logic must not sound feeling-led.");
    }
  }
  const pacePara = summary.traitsSummary[plan.traitsSummary.findIndex((p) => p.id === "pace")];
  if (pacePara) {
    const rel = survey.s1.C - (survey.s1.A + survey.s1.B + survey.s1.C + survey.s1.D) / 4;
    if (rel >= 0.5 && /\b(urgent|fast-paced|quick pace)\b/i.test(pacePara)) {
      errors.push("traitsSummary pace: high Pace must not sound urgent or fast.");
    }
    if (rel <= -0.5 && /\b(patient|methodical|steady pace)\b/i.test(pacePara)) {
      errors.push("traitsSummary pace: low Pace must not sound patient or methodical.");
    }
  }
  return errors;
}

function validateJobShiftDirections(summary: NarrativeSummary, plan: NarrativePlan): string[] {
  const errors: string[] = [];
  for (const item of plan.jobBehaviorSummary) {
    if (item.id === "overall") continue;
    const idx = plan.jobBehaviorSummary.findIndex((p) => p.id === item.id);
    const text = summary.jobBehaviorSummary[idx];
    if (!text) continue;
    const up = item.meaning.includes("more ") || item.meaning.includes("more,") || item.meaning.includes("requires them to be more");
    const down = item.meaning.includes("hold back") || item.meaning.includes("less ") || item.meaning.includes("temper their");
    if (item.id === "pace" && up && /\b(urgent|faster|quick)\b/i.test(text)) {
      errors.push("jobBehaviorSummary pace up must describe steadier/methodical tone, not urgent.");
    }
    if (item.id === "pace" && item.meaning.includes("faster") && /\b(steady|methodical|patient)\b/i.test(text)) {
      errors.push("jobBehaviorSummary pace down must describe faster/urgent tone, not steady.");
    }
    if (item.id === "logic" && down && /\b(objective|detached|fact-led)\b/i.test(text)) {
      errors.push("jobBehaviorSummary logic down must not sound objective.");
    }
    if (item.id === "logic" && up && /\b(feeling|sensitive|empathy)\b/i.test(text)) {
      errors.push("jobBehaviorSummary logic up must not sound feeling-led.");
    }
  }
  return errors;
}