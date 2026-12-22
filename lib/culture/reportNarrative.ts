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

/** CI Traits Summary Pace uses the C dot on the 0–10 graph, not distance from the profile arrow. */
function traitsAxisBand(
  axis: (typeof PRIMARY)[number],
  scores: TraitScores,
  arrow: number | null | undefined,
): "low" | "mid" | "high" {
  if (axis === "C") return level(scores.C);
  return band(delta(scores, arrow, axis));
}

function level(v: number): "low" | "mid" | "high" {
  if (v <= 3) return "low";
  if (v >= 7) return "high";
  return "mid";
}

const A: Record<"low" | "mid" | "high", string> = {
  low:
    "This individual tends to defer to group consensus and may prefer guidance before acting on their own. They are more comfortable when expectations, priorities, and approval paths are clear. Sudden responsibility without support may feel stressful rather than motivating.",
  mid:
    "This individual balances independent judgment with willingness to align when the situation calls for it. They can take ownership when needed but still value input from others before major commitments. Neither extreme autonomy nor extreme dependence describes them well.",
  high:
    "This individual is inclined to take initiative, make decisions directly, and push toward outcomes without waiting for full consensus. They are comfortable owning results and may become impatient when progress depends on prolonged committee-style discussion. Authority and accountability generally motivate rather than intimidate them.",
};

const B: Record<"low" | "mid" | "high", string> = {
  low:
    "A reserved person who needs time to become comfortable with others. Once familiarity is established, they are open with individuals but may remain quiet in larger groups. They tend to speak in a factual, direct manner and may prefer depth over breadth in workplace relationships.",
  mid:
    "They can shift between one-on-one rapport and group interaction depending on the task and setting. Social energy is available when the work requires it, but they do not need to be the center of attention to be effective. Relationship-building is situational rather than constant.",
  high:
    "They are outwardly engaging, persuasive in conversation, and comfortable drawing others into discussion. People often experience them as approachable and expressive. Roles that require frequent contact, influence, or visible teamwork tend to fit their natural style.",
};

const C: Record<"low" | "mid" | "high", string> = {
  low:
    "They are comfortable with urgency, multitasking, and environments that move quickly when priorities shift. Repetitive or slow-paced work may feel draining if it lacks visible momentum. They often prefer variety and a steady stream of short-cycle tasks.",
  mid:
    "They adapt pace to the work but still value some predictability in how tasks are sequenced. They can speed up or slow down as demands change without becoming either frantic or immovable. Moderate structure helps them stay productive.",
  high:
    "Laid back by nature, they prefer stability in their work environment. They can adjust to change, but often work best at a methodical pace with strong focus; interruptions and extra pressure may increase mistakes. Most effective when allowed to complete one task at a time, they may need deadlines spelled out clearly when priorities shift often.",
};

const D: Record<"low" | "mid" | "high", string> = {
  low:
    "They may prioritize big-picture goals over strict procedure and can tolerate ambiguity in how work gets done. Detailed compliance or heavy documentation may feel secondary unless tied to a clear outcome. They move forward even when every rule has not been predefined.",
  mid:
    "They use structure when it helps but do not rely on rules alone to make progress. Standards matter when quality or safety is at stake, yet they avoid letting process become an end in itself. Practical judgment guides how tightly they follow procedure.",
  high:
    "A careful individual who emphasizes accuracy, follow-through, and attention to detail; standards and expectations matter to them. They tend to use patience and caution in dealing with both tasks and people. Errors, loose ends, and unclear expectations are likely to concern them until resolved.",
};

const L: Record<"low" | "mid" | "high", string> = {
  low:
    "Emotional expression may be visible under pressure; reactions can be read by others in real time. They may need time to regain composure after conflict or surprise. What they feel is often communicated before they filter it for a professional audience.",
  mid:
    "They generally separate feeling from decision-making but are not fully detached when stakes rise. They can show empathy without letting emotion override logic in most situations. Under sustained stress, feeling and analysis may compete more openly.",
  high:
    "This individual may favor logic over emotions, but can see the value in using both when solving problems. They often present as composed and analytical, especially when others are heated. Personal feelings may be private even when they understand others' emotions clearly.",
};

const I: Record<"low" | "mid" | "high", string> = {
  low:
    "They favor practical, proven approaches over experimental ideas. Tradition and repeatable methods feel safer than untested change. Innovation is accepted when someone else has already demonstrated that it works.",
  mid:
    "They accept new ideas when grounded in purpose and can blend tradition with occasional innovation. They are neither rigid traditionalists nor constant experimenters. Useful novelty is welcome when it clearly improves results.",
  high:
    "They enjoy imaginative thinking, novel approaches, and connecting concepts in unconventional ways. Routine without creative outlets may feel limiting over time. They may propose alternatives others had not considered when problems need fresh angles.",
};

const TRAIT_AXIS_COPY = { A, B, C, D } as const;

const JOB_NEUTRAL: Record<(typeof PRIMARY)[number], string> = {
  A:
    "Independence and decision-making at work appear close to their natural trait baseline. They are neither markedly stretching nor noticeably holding back on autonomy in how they describe this role.",
  B:
    "Social engagement at work is described in line with their natural interpersonal style. The role does not appear to demand a large voluntary shift in how outgoing or reserved they must be.",
  C:
    "Pace at work is perceived as reasonably matched to their natural tempo. The culture does not strongly pull them toward either constant urgency or unusually slow, patient execution.",
  D:
    "Attention to detail and procedure at work aligns with their natural conformity profile. This is a dimension where perceived job demands and trait baseline appear well matched.",
};

function jobShiftProse(axis: (typeof PRIMARY)[number], shift: number): string {
  if (Math.abs(shift) < 1) {
    return JOB_NEUTRAL[axis];
  }
  if (shift > 0) {
    if (axis === "A") {
      return "The work culture is perceived as requiring more independence and decisiveness than this person tends to show naturally. They may be stretching beyond their comfort zone to initiate, decide, or own outcomes without as much alignment as they prefer.";
    }
    if (axis === "B") {
      return "This person perceives that a modest increase in social ability is required by the work culture. That perception is often tied to responsibilities that include motivating, encouraging, or persuading others beyond their default interpersonal style.";
    }
    if (axis === "C") {
      return "The work culture may require a more methodical approach than this individual normally undertakes, as well as a single-minded focus on one task at a time. They may be deliberately slowing down or narrowing focus to meet role expectations.";
    }
    return "This person perceives a need to take a more cautious approach to detail and the regulations of their specific work assignments. They may be elevating structure and follow-through compared with their natural tendency.";
  }
  if (axis === "A") {
    return "The work culture is perceived as requiring a more adaptable, cooperative approach than their natural preference for independent action. They may be delegating more, waiting for consensus, or softening directness to fit the role.";
  }
  if (axis === "B") {
    return "The work culture is perceived as requiring less outward sociability than their natural style. They may conserve social energy in groups or limit relationship-building to what the role strictly requires.";
  }
  if (axis === "C") {
    return "The work culture is perceived as requiring more urgency and faster tempo than their natural trait profile. They may be compressing cycles, accepting more interruptions, or pushing pace beyond what feels comfortable long term.";
  }
  return "The work culture is perceived as allowing less emphasis on strict procedure than their natural profile. They may be tolerating more ambiguity or delegating detail work to match cultural expectations.";
}

function jobLogicParagraph(traitL: number, jobL: number): string {
  const diff = jobL - traitL;
  if (diff >= 2) {
    return "At work they describe a need to show more emotional responsiveness or sensitivity than their natural logic-oriented style, often because the role involves varied people and personal situations that reward visible empathy.";
  }
  if (diff <= -2) {
    return "At work they may rely on logic and composure even more than in their trait profile, keeping emotional expression tightly managed when pressure or interpersonal friction rises.";
  }
  if (level(traitL) === "high") {
    return "This is a logical person whose composure at work is consistent with their natural trait profile. They typically separate analysis from emotional display when solving problems.";
  }
  return "Emotional tone at work is described in a way that is broadly consistent with their natural logic–feeling balance. Neither extreme detachment nor high emotional visibility dominates their self-description of the role.";
}

function jobIngenuityParagraph(traitI: number, jobI: number): string {
  const diff = jobI - traitI;
  if (diff >= 2) {
    return "They perceive the work culture as rewarding more imaginative or unconventional thinking than they naturally prefer, which may require deliberate experimentation beyond familiar methods.";
  }
  if (diff <= -2) {
    return "They perceive the role as favoring proven methods over novelty, and they may intentionally rely on established approaches even when their natural style would entertain more alternatives.";
  }
  return "Creative versus practical problem solving at work is described in line with their natural ingenuity level, without a strong sense of stretching or suppressing innovative thinking.";
}

function traitPatternIntro(patternLabel: string): string[] {
  return [
    `The following narrative summarizes the ${patternLabel} trait pattern — natural work-related behaviors when this person is not adapting conduct to meet job demands.`,
    "Each paragraph below reflects Autonomy, Social ability, Pace, Conformity, Logic, and Ingenuity in that order, interpreted relative to this individual's own profile center on the survey traits graph.",
    "Review these notes with someone trained on your organization's hiring and development process; they are summaries for discussion, not stand-alone decisions.",
  ];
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
  const intro = traitPatternIntro(patternLabel);
  const body: string[] = [];
  for (const axis of PRIMARY) {
    body.push(TRAIT_AXIS_COPY[axis][traitsAxisBand(axis, scores, arrow)]);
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
  jobPatternLabel: string,
): CiStyleSummary {
  const intro = [
    `The paragraphs below describe how this person perceives they need to behave to meet the demands associated with the ${jobPatternLabel} job-behavior pattern.`,
    "Comparing these notes to the traits summary can highlight adaptation, stretch, morale themes, or areas where the role and natural style are aligned.",
  ];
  const body: string[] = [];
  for (const axis of PRIMARY) {
    const t = delta(trait, traitArrow, axis);
    const j = delta(job, jobArrow, axis);
    body.push(jobShiftProse(axis, j - t));
  }

  const euShift = job.EU - trait.EU;
  if (euShift > 5) {
    body.push(
      "This person feels a need to exhibit a greater than normal amount of behavioral flexibility, adaptability, and energy within their work culture. Selecting substantially more behavior-related words for the job section than for traits often signals sustained stretch or higher perceived role demands.",
    );
  } else if (euShift < -5) {
    body.push(
      "They selected fewer behavior-related words for the job section than for traits, which may indicate they see the role as allowing a narrower behavioral range or requiring less self-monitoring than their general personality profile suggests.",
    );
  } else {
    body.push(
      "Energy use between traits and job behaviors is relatively consistent, suggesting moderate behavioral flexibility in how they view work demands rather than extreme adaptation in either direction.",
    );
  }

  body.push(jobLogicParagraph(trait.L, job.L));
  body.push(jobIngenuityParagraph(trait.I, job.I));
  return { title: "Job Behavior Summary", intro, body };
}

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