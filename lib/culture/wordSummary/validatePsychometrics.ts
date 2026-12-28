import type { PsychometricGuide } from "./shiftFacts";
import type { NarrativeSummary, SummaryPayload, Trait } from "./types";
import type { ValidationResult } from "./validator";
import { validatePage3Logic, validatePage4Logic } from "./validateLogic";

const P3_PACE_STEADIER =
  /\b(stead(y|ier)|methodical|patient|deliberate|consistent pace|slower|unhurried|predictability|routine)\b/i;
const P3_PACE_QUICKER =
  /\b(quick(er)? tempo|quick(er)? pace|fast(er)?|urgent|rapid|brisk|tight timeline|work well under pressure)\b/i;
const P3_PACE_CALM = /\b(calm and unhurried|unhurried|calm, patient|patient and calm)\b/i;
const P3_SOCIAL_OUTGOING = /\b(warm and outgoing|outgoing and warm|very outgoing|personable and engaging)\b/i;
const P3_SOCIAL_RESERVED = /\b(reserved|task-focused|factual, straightforward)\b/i;

const J_AUTONOMY_LESS =
  /\b(hold(s|ing)? back|step(ping)? (even )?further back|supportive|collaborative role|less initiative|cooperation|deference|shared decision|drive to take charge|take charge.{0,40}hold|stepping back|supporting role)\b/i;
const J_AUTONOMY_TOPIC =
  /\b(autonom|initiative|take charge|assertive|cooperative|supportive role|leadership|self-directed)\b/i;
const J_AUTONOMY_MORE =
  /\b(more assertive|take (more )?initiative|self-directed|push decisions|personal responsibility)\b/i;

const J_SOCIAL_MORE =
  /\b(more outgoing|persuasive|influencing others|building relationships)\b/i;
const J_SOCIAL_LESS =
  /\b(more factual|less persuasive|technical, concrete|concrete and tangible)\b/i;

const J_PACE_STEADIER = /\b(slower|steadier|methodical pace|deliberate tempo|repetitive and routine)\b/i;
const J_PACE_QUICKER =
  /\b(faster|more urgent|respond quickly|tighter timelines|juggle changing priorities)\b/i;

const J_DETAIL_MORE =
  /\b(detail-oriented|attention to detail|accuracy|procedure|structure|follow-through|order and accuracy|consistency and compliance|greater consistency|heighten attention)\b/i;
const J_DETAIL_LESS =
  /\b(less emphasis on detail|flexible|ambiguity|big picture|less concern for accuracy)\b/i;

const GENERIC_SYNTHESIS = /\bsynthesi[sz]e information\b/i;

const JOB_TRAIT_PATTERNS: Record<Trait, RegExp> = {
  A: /\b(take charge|assertive|initiative|supportive role|cooperation|self-directed|hold(s|ing)? back)\b/i,
  B: /\b(outgoing|persuasive|factual|communicat)\b/i,
  C: /\b(pace|tempo|methodical|urgent|quicker|steadier)\b/i,
  D: /\b(detail|accuracy|procedure|structure|flexible|big picture|compliance|order)\b/i,
};

function traitsText(s: NarrativeSummary): string {
  return s.traitsSummary.join(" ");
}

function jobText(s: NarrativeSummary): string {
  return s.jobBehaviorSummary.join(" ");
}

function validatePage3Pace(text: string, guide: PsychometricGuide): string[] {
  const errs: string[] = [];
  const c = guide.page3CenterRelative.C;
  if (c.direction === "higher" && P3_PACE_QUICKER.test(text) && !P3_PACE_STEADIER.test(text)) {
    errs.push(
      "Page 3 Pace: natural Pace is above profile center (steadier/more patient); do not describe a quicker tempo.",
    );
  }
  if (c.direction === "lower" && P3_PACE_STEADIER.test(text) && !P3_PACE_QUICKER.test(text)) {
    errs.push(
      "Page 3 Pace: natural Pace is below profile center (faster/urgent); do not describe a slow, patient pace only.",
    );
  }
  return errs;
}

function validatePage3SocialAndWords(traits: string, guide: PsychometricGuide): string[] {
  const errs: string[] = [];
  const b = guide.page3CenterRelative.B;
  if (b.direction === "lower" && P3_SOCIAL_OUTGOING.test(traits) && !P3_SOCIAL_RESERVED.test(traits)) {
    errs.push(
      "Page 3 Social: natural style is reserved/task-focused; do not let word nuance override with warm/outgoing-only phrasing.",
    );
  }
  if (b.direction === "higher" && P3_SOCIAL_RESERVED.test(traits) && !P3_SOCIAL_OUTGOING.test(traits)) {
    errs.push("Page 3 Social: natural style is outgoing; balance reserved wording with persuasive/social tone.");
  }
  const c = guide.page3CenterRelative.C;
  if (c.direction === "lower" && P3_PACE_CALM.test(traits) && !P3_PACE_QUICKER.test(traits)) {
    errs.push(
      "Page 3 Pace: natural pace is quicker; calm/unhurried wording contradicts the score — use nuance only when it agrees.",
    );
  }
  if (c.direction === "higher" && P3_PACE_QUICKER.test(traits) && !P3_PACE_STEADIER.test(traits)) {
    errs.push("Page 3 Pace: natural pace is steadier; do not describe a quicker tempo.");
  }
  return errs;
}

function validatePage4Trait(
  job: string,
  trait: Trait,
  fact: PsychometricGuide["page4JobShifts"][Trait],
): string[] {
  const errs: string[] = [];
  const mentionsTrait = JOB_TRAIT_PATTERNS[trait].test(job);

  if (!fact.mentionInJobSummary) {
    if (trait === "A" && (J_AUTONOMY_MORE.test(job) || J_AUTONOMY_LESS.test(job))) {
      errs.push(
        `Page 4 Autonomy: shift magnitude ${fact.delta} is below ${0.75}; do not describe a job-related autonomy shift.`,
      );
    }
    if (trait === "B" && (J_SOCIAL_MORE.test(job) || J_SOCIAL_LESS.test(job))) {
      errs.push(
        `Page 4 Social Ability: shift ${fact.delta} is negligible; do not describe adapting to appear more or less outgoing.`,
      );
    }
    if (trait === "C" && (J_PACE_STEADIER.test(job) || J_PACE_QUICKER.test(job))) {
      errs.push(`Page 4 Pace: shift ${fact.delta} is below threshold; omit perceived pace change.`);
    }
    if (trait === "D" && (J_DETAIL_MORE.test(job) || J_DETAIL_LESS.test(job))) {
      errs.push(`Page 4 Detail: shift ${fact.delta} is below threshold; omit perceived detail/structure shift.`);
    }
    return errs;
  }

  if (trait === "A") {
    if (fact.direction === "lower") {
      if (J_AUTONOMY_MORE.test(job)) {
        errs.push("Page 4 Autonomy: direction is down — must not say they need to be more assertive.");
      }
      if (!J_AUTONOMY_LESS.test(job)) {
        errs.push(
          "Page 4 Autonomy: significant downward shift — include holding back / stepping back into a supportive role.",
        );
      }
    } else if (fact.direction === "higher") {
      if (J_AUTONOMY_LESS.test(job) && !J_AUTONOMY_MORE.test(job)) {
        errs.push("Page 4 Autonomy: direction is up — do not describe holding back or stepping back.");
      }
      if (!J_AUTONOMY_MORE.test(job) && mentionsTrait) {
        errs.push("Page 4 Autonomy: upward shift — describe greater assertiveness or initiative at work.");
      }
    }
  }

  if (trait === "B") {
    if (fact.direction === "higher") {
      if (J_SOCIAL_LESS.test(job) && !J_SOCIAL_MORE.test(job)) {
        errs.push("Page 4 Social: direction is up — do not describe a colder or more factual style only.");
      }
      if (J_SOCIAL_MORE.test(job) === false && mentionsTrait) {
        errs.push("Page 4 Social: upward shift — mention more outgoing or persuasive adaptation.");
      }
    } else if (fact.direction === "lower") {
      if (J_SOCIAL_MORE.test(job) && !J_SOCIAL_LESS.test(job)) {
        errs.push("Page 4 Social: direction is down — do not say they adapt to appear more outgoing.");
      }
    }
  }

  if (trait === "C") {
    if (fact.direction === "higher") {
      if (J_PACE_QUICKER.test(job) && !J_PACE_STEADIER.test(job)) {
        errs.push("Page 4 Pace: relative shift up — job calls for steadier/slower pace, not more urgency.");
      }
    } else if (fact.direction === "lower") {
      if (J_PACE_STEADIER.test(job) && !J_PACE_QUICKER.test(job)) {
        errs.push("Page 4 Pace: relative shift down — job calls for faster urgency, not steadier routine.");
      }
    }
  }

  if (trait === "D") {
    if (fact.direction === "higher") {
      if (J_DETAIL_LESS.test(job) && !J_DETAIL_MORE.test(job)) {
        errs.push("Page 4 Detail: direction is up — do not describe less structure or flexibility only.");
      }
    } else if (fact.direction === "lower") {
      if (J_DETAIL_MORE.test(job) && !J_DETAIL_LESS.test(job)) {
        errs.push(
          "Page 4 Detail: direction is down (less detail) — do not describe greater accuracy, order, or compliance.",
        );
      }
      if (!J_DETAIL_LESS.test(job) && mentionsTrait) {
        errs.push("Page 4 Detail: downward shift — describe less emphasis on detail/procedure at work.");
      }
    }
  }

  return errs;
}

function validateWordIndividuality(
  s: NarrativeSummary,
  payload: SummaryPayload,
  guide: PsychometricGuide,
): string[] {
  if (guide.sparseWords) return [];
  const errs: string[] = [];
  const all = `${traitsText(s)} ${jobText(s)}`;
  if (GENERIC_SYNTHESIS.test(all)) {
    errs.push(
      'Avoid generic "synthesize information" boilerplate; reflect this candidate\'s word nuance and pattern.',
    );
  }
  void payload;
  if (/Overall, this person adapts how they synthesize/i.test(all)) {
    errs.push(
      "Avoid repeating the same generic synthesis closing; vary wording and tie it to this person's pattern and word nuance.",
    );
  }
  return errs;
}

export function validateNarrativePsychometrics(
  summary: NarrativeSummary,
  guide: PsychometricGuide,
  payload: SummaryPayload,
): ValidationResult {
  const traits = traitsText(summary);
  const job = jobText(summary);
  const errors = [
    ...validatePage3Pace(traits, guide),
    ...validatePage3SocialAndWords(traits, guide),
    ...validatePage3Logic(traits, payload),
    ...validatePage4Logic(job, payload, guide),
    ...(["A", "B", "C", "D"] as Trait[]).flatMap((t) =>
      validatePage4Trait(job, t, guide.page4JobShifts[t]),
    ),
    ...validateWordIndividuality(summary, payload, guide),
  ];
  return { ok: errors.length === 0, errors };
}