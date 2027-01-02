import type { NarrativePlan } from "./narrativePlan";
import { buildPsychometricGuide } from "./shiftFacts";
import type { NarrativeSummary, SummaryPayload, SurveyResult } from "./types";
import { validateNarrativePsychometrics } from "./validatePsychometrics";
import { euTier, liTier } from "./payload";
import { page3Band, positionFromBand } from "./narrativePlanBands";
import { themeReversalErrors } from "./planThemeValidation";
import {
  adverbOpeningError,
  behaviorInOpeningError,
  limitedFlexibilityEnergyError,
  repeatedOpeningFailures,
} from "./styleChecks";

export type ValidationResult = { ok: boolean; errors: string[] };

export type ParagraphValidation = {
  section: "traitsSummary" | "jobBehaviorSummary";
  id: string;
  index: number;
  errors: string[];
};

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
    re: /\b(\bband\b|\btier\b|absolute level|profile center|\bbaseline\b|registers? (at|as)|\bsynthesis\b|logic (vs\.?|versus) emotion|trait arrow|psychometric|payload|pronounced level|moderate degree)\b/i,
  },
  {
    name: "intensity meta label",
    re: /\b(this (shift|adjustment) (stands out|registers)|registers as a (mild|strong)|mild demand|strong requirement)\b/i,
  },
  {
    name: "filler closing",
    re: /\b(this shows up clearly in daily workflow choices)\b/i,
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

export type ValidatePlanOptions = {
  /** V14 §1.3 — after retry, accept 10–11 words if otherwise valid. */
  lenientShort?: boolean;
  /** V12 §7.2 — slight page overage: trim on retry instead of hard fail. */
  lenientPage?: boolean;
  /** Fallback templates are not retried for style. */
  skipStyleChecks?: boolean;
};

const PAGE_WORD_MAX = 450;
const PAGE_WORD_LENIENT = 480;

function paragraphErrors(
  section: "traitsSummary" | "jobBehaviorSummary",
  id: string,
  index: number,
  p: string,
  opts?: ValidatePlanOptions,
): string[] {
  const errors: string[] = [];
  const tag = `${section}[${id}]`;
  const minWords = opts?.lenientShort ? 8 : 12;
  const wc = wordCount(p);
  if (typeof p !== "string" || wc < minWords) {
    errors.push(`${tag} is empty or under ${minWords} words.`);
    return errors;
  }
  if (!opts?.skipStyleChecks && (wc < 18 || sentenceCount(p) < 2)) {
    errors.push(`${tag} needs at least 18 words and two sentences.`);
  }
  if (wordCount(p) > 80) errors.push(`${tag} exceeds 80 words.`);
  for (const c of CHECKS) {
    if (c.name === "self-comparison filler" && (section === "jobBehaviorSummary" || id === "energy")) {
      continue;
    }
    if (c.re.test(p)) errors.push(`${tag} ${c.name}.`);
  }
  return errors;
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
  if (j.length < 1 || j.length > 12) errors.push(`jobBehaviorSummary must have 1 to 12 paragraphs (got ${j.length}).`);

  t.forEach((p, i) => errors.push(...paragraphErrors("traitsSummary", String(i), i, String(p))));
  j.forEach((p, i) => errors.push(...paragraphErrors("jobBehaviorSummary", String(i), i, String(p))));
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

function oppositeLogicError(text: string, tier: "low" | "moderate" | "high"): string | null {
  if (
    tier === "low" &&
    /\b(balanced between facts and feelings|objective and fact-led|fact-led and objective)\b/i.test(text)
  ) {
    return "logic: low Logic must not sound objective or balanced.";
  }
  if (tier === "high" && /\b(feeling-led|empathy-led|guided by feelings)\b/i.test(text)) {
    return "logic: high Logic must not sound feeling-led.";
  }
  return null;
}

/** V12 §7.3 — only clear opposite statements, allow contrast clauses. */
function validatePlanDirections(summary: NarrativeSummary, plan: NarrativePlan, survey: SurveyResult): string[] {
  const errors: string[] = [];
  const logicIdx = plan.traitsSummary.findIndex((p) => p.id === "logic");
  if (logicIdx >= 0) {
    const text = summary.traitsSummary[logicIdx];
    const tier = liTier(survey.s1.L);
    const msg = oppositeLogicError(text, tier);
    if (msg) errors.push(`traitsSummary[logic] ${msg}`);
  }
  const paceIdx = plan.traitsSummary.findIndex((p) => p.id === "pace");
  if (paceIdx >= 0) {
    const text = summary.traitsSummary[paceIdx];
    const band = page3Band(survey.s1, "C");
    const pos = positionFromBand(band);
    const dislikesSlow =
      /\b(slow, methodical|patient and steady)\b/i.test(text) &&
      /\b(frustrat\w*|dislik\w*|resist\w*|unsettle\w*|difficult)\b/i.test(text);
    const contra =
      (pos === "high" &&
        /\b(prefers a fast pace|quick pace|urgent pace)\b/i.test(text) &&
        !/\brather than\b/i.test(text)) ||
      (pos === "low" &&
        /\b(patient and steady|slow, methodical)\b/i.test(text) &&
        !/\brather than\b/i.test(text) &&
        !dislikesSlow);
    if (contra) errors.push("traitsSummary[pace] direction contradicts planned pace position.");
  }
  return errors;
}

/** V19 §1.4.1 — common first names only; ordinary sentence-opening words are never names. */
const COMMON_FIRST_NAMES = ["Alex", "Sarah", "John", "Maria", "David"] as const;

/** V19 §1.4.1 — match listed first names as whole words anywhere, including sentence start. */
export function inventedNameErrors(
  section: "traitsSummary" | "jobBehaviorSummary",
  paras: string[],
  _profilePattern?: string,
  ids?: string[],
): string[] {
  const errors: string[] = [];
  paras.forEach((p, i) => {
    const tag = ids?.[i] ?? String(i);
    for (const name of COMMON_FIRST_NAMES) {
      if (new RegExp(`\\b${name}\\b`).test(p)) {
        errors.push(`${section}[${tag}] invented name "${name}" (banned term).`);
      }
    }
  });
  return errors;
}

export function validateNarrativeForPlan(
  summary: NarrativeSummary,
  plan: NarrativePlan,
  payload: SummaryPayload,
  survey: SurveyResult,
  opts?: ValidatePlanOptions,
): ValidationResult {
  const paragraphResults = validatePlanParagraphs(summary, plan, payload, survey, opts);
  const errors = paragraphResults.flatMap((p) => p.errors);
  return { ok: errors.length === 0, errors };
}

export function validatePlanParagraphs(
  summary: NarrativeSummary,
  plan: NarrativePlan,
  payload: SummaryPayload,
  survey: SurveyResult,
  opts?: ValidatePlanOptions,
): ParagraphValidation[] {
  const out: ParagraphValidation[] = [];
  const pushSection = (
    section: "traitsSummary" | "jobBehaviorSummary",
    plans: NarrativePlan["traitsSummary"],
    paras: string[],
  ) => {
    plans.forEach((pl, index) => {
      const p = paras[index] ?? "";
      const local = paragraphErrors(section, pl.id, index, p, opts);
      for (const e of themeReversalErrors(p, pl.themes)) {
        local.push(`${section}[${pl.id}] ${e}`);
      }
      if (
        section === "jobBehaviorSummary" &&
        pl.id === "overall" &&
        /^The biggest change is/i.test(pl.meaning) &&
        !/\b(biggest|largest|stands out)\b/i.test(p)
      ) {
        local.push(`${section}[overall] must name the biggest change.`);
      }
      if (
        section === "jobBehaviorSummary" &&
        pl.id === "overall" &&
        /fairly small/i.test(pl.meaning) &&
        /\b(largest shift|biggest change|biggest adjustment)\b/i.test(p)
      ) {
        local.push(`${section}[overall] must not name a largest or biggest shift.`);
      }
      if (section === "traitsSummary" && pl.id === "energy" && limitedFlexibilityEnergyError(p, pl.meaning)) {
        local.push(`${section}[energy] limited flexibility meaning is missing.`);
      }
      out.push({ section, id: pl.id, index, errors: local });
    });
  };

  if (summary.traitsSummary.length !== plan.traitsSummary.length) {
    out.push({
      section: "traitsSummary",
      id: "_count",
      index: -1,
      errors: [`traitsSummary must have ${plan.traitsSummary.length} paragraphs (got ${summary.traitsSummary.length}).`],
    });
  }
  if (summary.jobBehaviorSummary.length !== plan.jobBehaviorSummary.length) {
    out.push({
      section: "jobBehaviorSummary",
      id: "_count",
      index: -1,
      errors: [
        `jobBehaviorSummary must have ${plan.jobBehaviorSummary.length} paragraphs (got ${summary.jobBehaviorSummary.length}).`,
      ],
    });
  }

  pushSection("traitsSummary", plan.traitsSummary, summary.traitsSummary);
  pushSection("jobBehaviorSummary", plan.jobBehaviorSummary, summary.jobBehaviorSummary);

  if (!opts?.skipStyleChecks) {
    applyStyleChecks(out, "traitsSummary", plan.traitsSummary, summary.traitsSummary);
    applyStyleChecks(out, "jobBehaviorSummary", plan.jobBehaviorSummary, summary.jobBehaviorSummary);
  }

  const traitsWords = summary.traitsSummary.reduce((n, p) => n + wordCount(p), 0);
  const jobWords = summary.jobBehaviorSummary.reduce((n, p) => n + wordCount(p), 0);
  const slightOk = opts?.lenientPage;
  if (traitsWords > PAGE_WORD_LENIENT) {
    out.push({
      section: "traitsSummary",
      id: "_page",
      index: -1,
      errors: [
        `traitsSummary page exceeds ${PAGE_WORD_LENIENT} words (${traitsWords}); shorten on retry.`,
      ],
    });
  } else if (traitsWords > PAGE_WORD_MAX && !slightOk) {
    out.push({
      section: "traitsSummary",
      id: "_page",
      index: -1,
      errors: [
        `traitsSummary page exceeds ${PAGE_WORD_MAX} words (${traitsWords}); trim on retry.`,
      ],
    });
  }
  if (jobWords > PAGE_WORD_LENIENT) {
    out.push({
      section: "jobBehaviorSummary",
      id: "_page",
      index: -1,
      errors: [
        `jobBehaviorSummary page exceeds ${PAGE_WORD_LENIENT} words (${jobWords}); shorten on retry.`,
      ],
    });
  } else if (jobWords > PAGE_WORD_MAX && !slightOk) {
    out.push({
      section: "jobBehaviorSummary",
      id: "_page",
      index: -1,
      errors: [
        `jobBehaviorSummary page exceeds ${PAGE_WORD_MAX} words (${jobWords}); trim on retry.`,
      ],
    });
  }

  const energyDown = plan.jobBehaviorSummary.find((p) => p.id === "energy" && p.meaning.includes("less drive"));
  const energyIdx = energyDown ? plan.jobBehaviorSummary.findIndex((p) => p.id === "energy") : -1;
  const energyPara = energyIdx >= 0 ? summary.jobBehaviorSummary[energyIdx] : "";
  const direction = [...validatePlanDirections(summary, plan, survey)];
  if (energyPara && /\b(stamina|tiring|tires)\b/i.test(energyPara)) {
    direction.push("jobBehaviorSummary[energy] down must not mention stamina or tiring.");
  }
  direction.push(
    ...inventedNameErrors(
      "traitsSummary",
      summary.traitsSummary,
      plan.profilePattern,
      plan.traitsSummary.map((p) => p.id),
    ),
    ...inventedNameErrors(
      "jobBehaviorSummary",
      summary.jobBehaviorSummary,
      plan.profilePattern,
      plan.jobBehaviorSummary.map((p) => p.id),
    ),
  );
  for (const e of direction) {
    const m = e.match(/^(traitsSummary|jobBehaviorSummary)\[(\w+)\]/);
    if (m) {
      const existing = out.find((x) => x.section === m[1] && x.id === m[2]);
      if (existing) existing.errors.push(e);
      else
        out.push({
          section: m[1] as "traitsSummary" | "jobBehaviorSummary",
          id: m[2],
          index: -1,
          errors: [e],
        });
    } else {
      out.push({ section: "traitsSummary", id: "_direction", index: -1, errors: [e] });
    }
  }

  if (process.env.CULTURE_NARRATIVE_LEGACY_PSYCH_CHECK === "1") {
    const guide = buildPsychometricGuide(survey);
    const psych = validateNarrativePsychometrics(summary, guide, payload);
    if (psych.errors.length) {
      out.push({ section: "traitsSummary", id: "_psych", index: -1, errors: psych.errors });
    }
  }

  return out;
}

function applyStyleChecks(
  out: ParagraphValidation[],
  section: "traitsSummary" | "jobBehaviorSummary",
  plans: NarrativePlan["traitsSummary"],
  paras: string[],
): void {
  for (const i of repeatedOpeningFailures(paras)) {
    const id = plans[i]?.id ?? String(i);
    const row = out.find((x) => x.section === section && x.id === id);
    const err = `${section}[${id}] Repeated opening: start this paragraph differently from the other paragraphs on this page.`;
    if (row) row.errors.push(err);
    else out.push({ section, id, index: i, errors: [err] });
  }
  paras.forEach((p, i) => {
    const id = plans[i]?.id ?? String(i);
    const row = out.find((x) => x.section === section && x.id === id);
    const push = (err: string) => {
      if (row) row.errors.push(err);
      else out.push({ section, id, index: i, errors: [err] });
    };
    if (behaviorInOpeningError(p)) {
      push(`${section}[${id}] "Behavior in" opening: Start with the person or the situation.`);
      return;
    }
    if (!adverbOpeningError(p)) return;
    push(`${section}[${id}] Adverb opening: Do not start with an adverb. Start with the person or the situation.`);
  });
}

export function failedParagraphs(results: ParagraphValidation[]): ParagraphValidation[] {
  return results.filter((p) => p.errors.length > 0 && !p.id.startsWith("_"));
}

export const CHECKS_PASSED_LABELS = [
  "length",
  "digits",
  "banned terms",
  "name check",
  "negated theme",
  "direction",
  "repeated openings",
] as const;

export function checksPassedFromErrors(errors: string[]): string[] {
  const failed = new Set<string>();
  for (const e of errors) {
    if (/under \d+ words|at least 18 words|exceeds \d+ words|empty or under/.test(e)) failed.add("length");
    if (/contains a digit|spelled-out score/.test(e)) failed.add("digits");
    if (/banned term|quoted text|word-list|Job Pattern|pass\/fail|recipient|addresses the reader|jargon|filler/.test(e)) {
      failed.add("banned terms");
    }
    if (/invented name/.test(e)) failed.add("name check");
    if (/Theme reversed/.test(e)) failed.add("negated theme");
    if (/direction|must not sound|must not mention stamina|biggest change/.test(e)) failed.add("direction");
    if (/Repeated opening|Adverb opening|"Behavior in" opening/.test(e)) failed.add("repeated openings");
  }
  return CHECKS_PASSED_LABELS.filter((c) => !failed.has(c));
}