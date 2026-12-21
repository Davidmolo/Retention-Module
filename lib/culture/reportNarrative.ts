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

function jobShiftLine(axis: (typeof PRIMARY)[number], shift: number): string {
  if (Math.abs(shift) < 1) {
    return `${axis}: Perceived job behavior is close to natural traits; little voluntary adaptation is indicated on this scale.`;
  }
  if (shift > 0) {
    if (axis === "A") {
      return `${axis}: The work culture is perceived as requiring more independence and decisiveness than this person tends to show naturally.`;
    }
    if (axis === "B") {
      return `${axis}: The work culture is perceived as requiring more sociability and outward engagement than their natural trait profile.`;
    }
    if (axis === "C") {
      return `${axis}: The work culture is perceived as requiring a steadier, more patient pace than their natural trait profile (high C = calmer tempo).`;
    }
    return `${axis}: The work culture is perceived as requiring more structure and attention to detail than their natural trait profile.`;
  }
  if (axis === "C") {
    return `${axis}: The work culture is perceived as requiring more urgency and faster tempo than their natural trait profile (low C vs their baseline).`;
  }
  return `${axis}: The work culture is perceived as requiring less emphasis on this dimension than their natural trait profile; they may be holding back to fit the role.`;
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
    "They often present as reserved in groups and may need time before engaging socially at work.",
  mid:
    "They can shift between one-on-one rapport and group interaction depending on the task.",
  high:
    "They are outwardly engaging, persuasive in conversation, and comfortable drawing others into discussion.",
};

const C: Record<"low" | "mid" | "high", string> = {
  low:
    "They prefer a steady, methodical pace and may resist frequent interruptions or abrupt priority changes.",
  mid:
    "They adapt pace to the work but still value some predictability in how tasks are sequenced.",
  high:
    "They are comfortable with urgency, multitasking, and environments that move quickly.",
};

const D: Record<"low" | "mid" | "high", string> = {
  low:
    "They may prioritize big-picture goals over strict procedure and can tolerate ambiguity in how work gets done.",
  mid:
    "They use structure when it helps but do not rely on rules alone to make progress.",
  high:
    "They emphasize accuracy, follow-through, and attention to detail; standards and expectations matter to them.",
};

const L: Record<"low" | "mid" | "high", string> = {
  low:
    "Emotional expression may be visible under pressure; reactions can be read by others in real time.",
  mid:
    "They generally separate feeling from decision-making but are not fully detached when stakes rise.",
  high:
    "They lean on logic and composure, and may downplay sharing emotion while solving problems.",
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

export function buildTraitsSummaryParagraphs(
  scores: TraitScores,
  arrow: number | null | undefined,
  patternLabel: string,
): string[] {
  const paras: string[] = [];
  paras.push(
    `Overall trait pattern: ${patternLabel}. Energy units: ${scores.EU}. The notes below interpret Autonomy (A), Social ability (B), Pace (C), Conformity (D), Logic (L), and Ingenuity (I) relative to this person's own profile center.`,
  );
  for (const axis of PRIMARY) {
    paras.push(
      `${axis} (relative to profile center): ${TRAIT_AXIS_COPY[axis][band(delta(scores, arrow, axis))]}`,
    );
  }
  paras.push(`Logic (L): ${L[level(scores.L)]}`);
  paras.push(`Ingenuity (I): ${I[level(scores.I)]}`);
  return paras;
}

export function buildJobBehaviorSummaryParagraphs(
  trait: TraitScores,
  job: TraitScores,
  traitArrow: number | null | undefined,
  jobArrow: number | null | undefined,
  jobPatternLabel: string,
): string[] {
  const paras: string[] = [];
  paras.push(
    `Job behavior pattern: ${jobPatternLabel}. Energy units for how they believe they must behave at work: ${job.EU}. These notes compare job perceptions to trait baselines.`,
  );

  for (const axis of PRIMARY) {
    const t = delta(trait, traitArrow, axis);
    const j = delta(job, jobArrow, axis);
    paras.push(jobShiftLine(axis, j - t));
  }

  const euShift = job.EU - trait.EU;
  if (euShift > 5) {
    paras.push(
      "They report checking substantially more behavior-related words at work than in the trait section, which can signal sustained behavioral stretch or higher perceived demands in the role.",
    );
  } else if (euShift < -5) {
    paras.push(
      "They selected fewer behavior-related words for the job section than for traits, which may indicate they see the role as allowing a narrower range of behaviors.",
    );
  } else {
    paras.push(
      "Energy use between traits and job behaviors is relatively consistent, suggesting moderate behavioral flexibility in how they view work demands.",
    );
  }

  paras.push(`Logic at work (L): ${L[level(job.L)]}`);
  paras.push(`Ingenuity at work (I): ${I[level(job.I)]}`);
  return paras;
}