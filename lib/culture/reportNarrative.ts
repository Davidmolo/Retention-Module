import type { TraitScores } from "./types";

const PRIMARY = ["A", "B", "C", "D"] as const;

function delta(scores: TraitScores, arrow: number | null | undefined, axis: (typeof PRIMARY)[number]) {
  const a = arrow ?? (scores.A + scores.B + scores.C + scores.D) / 4;
  return scores[axis] - a;
}

function band(d: number): "low" | "mid" | "high" {
  if (d <= -1) return "low";
  if (d >= 1) return "high";
  return "mid";
}

function level(v: number): "low" | "mid" | "high" {
  if (v <= 3) return "low";
  if (v >= 7) return "high";
  return "mid";
}

const A: Record<"low" | "mid" | "high", string> = {
  low:
    "This individual tends to defer to group consensus and may prefer guidance before acting on their own.",
  mid:
    "This individual balances independent judgment with willingness to align when the situation calls for it.",
  high:
    "This individual is inclined to take initiative, make decisions directly, and push toward outcomes without waiting for full consensus.",
};

const B: Record<"low" | "mid" | "high", string> = {
  low:
    "A reserved person who needs time to become comfortable with others. Once familiarity is established, they may remain quiet in groups and speak in a factual, direct manner.",
  mid:
    "They can shift between one-on-one rapport and group interaction depending on the task and setting.",
  high:
    "They are outwardly engaging, persuasive in conversation, and comfortable drawing others into discussion.",
};

/** High Pace (C) = steadier, more methodical; low C = more urgency (Culture Index graph semantics). */
const C: Record<"low" | "mid" | "high", string> = {
  low:
    "They are comfortable with urgency, multitasking, and environments that move quickly when priorities shift.",
  mid:
    "They adapt pace to the work but still value some predictability in how tasks are sequenced.",
  high:
    "Laid back by nature, they prefer stability in their work environment. They can adjust to change, but often work best at a methodical pace with strong focus; interruptions and extra pressure may increase mistakes.",
};

const D: Record<"low" | "mid" | "high", string> = {
  low:
    "They may prioritize big-picture goals over strict procedure and can tolerate ambiguity in how work gets done.",
  mid:
    "They use structure when it helps but do not rely on rules alone to make progress.",
  high:
    "A careful individual who emphasizes accuracy, follow-through, and attention to detail; standards and expectations matter to them.",
};

const L: Record<"low" | "mid" | "high", string> = {
  low:
    "Emotional expression may be visible under pressure; reactions can be read by others in real time.",
  mid:
    "They generally separate feeling from decision-making but are not fully detached when stakes rise.",
  high:
    "This individual may favor logic over emotions, but can see the value in using both when solving problems.",
};

const I: Record<"low" | "mid" | "high", string> = {
  low:
    "They favor practical, proven approaches over experimental ideas.",
  mid:
    "They accept new ideas when grounded in purpose and can blend tradition with occasional innovation.",
  high:
    "They enjoy imaginative thinking, novel approaches, and connecting concepts in unconventional ways.",
};

const TRAIT_AXIS_COPY = { A, B, C, D } as const;

function jobShiftProse(axis: (typeof PRIMARY)[number], shift: number): string {
  if (Math.abs(shift) < 1) {
    return "Perceived job behavior on this dimension is close to natural traits; little voluntary adaptation is indicated.";
  }
  if (shift > 0) {
    if (axis === "A") {
      return "The work culture is perceived as requiring more independence and decisiveness than this person tends to show naturally.";
    }
    if (axis === "B") {
      return "This person perceives that a modest increase in social ability is required by the work culture, often when the role involves motivating or persuading others.";
    }
    if (axis === "C") {
      return "The work culture may require a more methodical, patient pace than this individual normally undertakes, with stronger focus on one task at a time.";
    }
    return "This person perceives a need to take a more cautious approach to detail and the regulations of their work assignments.";
  }
  if (axis === "A") {
    return "The work culture is perceived as requiring a more adaptable approach to rules and delegation than they naturally prefer.";
  }
  if (axis === "B") {
    return "The work culture is perceived as requiring less outward sociability than their natural style; they may conserve energy in group settings.";
  }
  if (axis === "C") {
    return "The work culture is perceived as requiring more urgency and faster tempo than their natural trait profile.";
  }
  return "The work culture is perceived as requiring less emphasis on strict procedure than their natural trait profile.";
}

export type CiStyleSummary = {
  title: string;
  intro: string[];
  body: string[];
};

export function buildTraitsSummaryContent(
  scores: TraitScores,
  arrow: number | null | undefined,
  patternLabel: string,
): CiStyleSummary {
  const intro = [
    `The paragraphs below summarize natural trait tendencies for the ${patternLabel} profile — who this person is when not modifying behavior to meet job demands.`,
  ];
  const body: string[] = [];
  for (const axis of PRIMARY) {
    body.push(TRAIT_AXIS_COPY[axis][band(delta(scores, arrow, axis))]);
  }
  body.push(L[level(scores.L)]);
  body.push(I[level(scores.I)]);
  return { title: "Traits Summary", intro, body };
}

export function buildJobBehaviorSummaryContent(
  trait: TraitScores,
  job: TraitScores,
  traitArrow: number | null | undefined,
  jobArrow: number | null | undefined,
  _jobPatternLabel: string,
): CiStyleSummary {
  const body: string[] = [];
  for (const axis of PRIMARY) {
    const t = delta(trait, traitArrow, axis);
    const j = delta(job, jobArrow, axis);
    body.push(jobShiftProse(axis, j - t));
  }

  const euShift = job.EU - trait.EU;
  if (euShift > 5) {
    body.push(
      "This person feels a need to exhibit a greater than normal amount of behavioral flexibility, adaptability, and energy within their work culture.",
    );
  } else if (euShift < -5) {
    body.push(
      "They selected fewer behavior-related words for the job section than for traits, which may indicate they see the role as allowing a narrower range of behaviors.",
    );
  } else {
    body.push(
      "Energy use between traits and job behaviors is relatively consistent, suggesting moderate behavioral flexibility in how they view work demands.",
    );
  }

  body.push(L[level(job.L)]);
  body.push(I[level(job.I)]);
  return { title: "Job Behavior Summary", intro: [], body };
}

/** Flat paragraphs for legacy callers (intro then body). */
export function buildTraitsSummaryParagraphs(
  scores: TraitScores,
  arrow: number | null | undefined,
  patternLabel: string,
): string[] {
  const { intro, body } = buildTraitsSummaryContent(scores, arrow, patternLabel);
  return [...intro, ...body];
}

export function buildJobBehaviorSummaryParagraphs(
  trait: TraitScores,
  job: TraitScores,
  traitArrow: number | null | undefined,
  jobArrow: number | null | undefined,
  jobPatternLabel: string,
): string[] {
  const { intro, body } = buildJobBehaviorSummaryContent(
    trait,
    job,
    traitArrow,
    jobArrow,
    jobPatternLabel,
  );
  return [...intro, ...body];
}