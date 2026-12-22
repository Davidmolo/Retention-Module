import type { TraitScores } from "../types";

const PRIMARY = ["A", "B", "C", "D"] as const;

function d(scores: TraitScores, arrow: number, axis: (typeof PRIMARY)[number]) {
  return scores[axis] - arrow;
}

/** Job-behavior summary prose aligned with Mantas redesign v2 tone (no intro block). */
export function redesignJobBehaviorParagraphs(
  trait: TraitScores,
  job: TraitScores,
  traitArrow: number,
  jobArrow: number,
): string[] {
  const out: string[] = [];
  const bShift = d(job, jobArrow, "B") - d(trait, traitArrow, "B");
  const cShift = d(job, jobArrow, "C") - d(trait, traitArrow, "C");
  const dShift = d(job, jobArrow, "D") - d(trait, traitArrow, "D");

  if (trait.B - job.B >= 2 || bShift <= -2) {
    out.push(
      "Because of the work environment, this person is communicating in a more factual and less persuasive way than comes naturally to them. This shift typically reflects a greater focus on the technical, concrete, and tangible parts of their responsibilities.",
    );
  }

  if (cShift >= 2 || job.C - trait.C >= 2) {
    out.push(
      "They feel that the job calls for a slower, steadier, and more methodical pace. They may also see many parts of their assignments as repetitive and routine.",
    );
    out.push(
      "A more methodical approach is seen as necessary in this work culture, and it may feel tiresome over time, given the increased need for repetitive, methodical, and predictable work.",
    );
  } else if (cShift <= -2) {
    out.push(
      "They feel the job calls for a faster pace and more urgency than their natural work style. They may be compressing cycles or accepting more interruptions to keep up with perceived role demands.",
    );
  }

  if (dShift >= 1) {
    out.push(
      "The work environment is also perceived as requiring stronger attention to detail and more consistent follow-through. The position is seen as calling for a greater degree of structure, procedure, and compliance, which can also point to a stronger need for accuracy and a more cautious, conservative approach to the work.",
    );
  }
  if (job.D - trait.D >= 1) {
    out.push(
      "This person feels they must be considerably more detail-oriented and precise in their assignments. This is typical of someone who also has to be very concerned with the accuracy, specificity, and completeness of their work.",
    );
  }

  const euDelta = job.EU - trait.EU;
  if (euDelta < -5) {
    out.push(
      "They are drawing on less energy at work than is typical for them, and they do not see a need to stretch their energy any further, at least as they view their current work environment.",
    );
  } else if (euDelta > 5) {
    out.push(
      "They feel a need to exhibit more behavioral flexibility and energy within their work culture than is typical for them, sustaining an elevated level of adaptation over time.",
    );
  }

  if (trait.I - job.I >= 3) {
    out.push(
      "They are not using their natural level of ingenuity in this work setting. Over time, this can leave them feeling underused and may affect their morale.",
    );
  } else if (job.I - trait.I >= 3) {
    out.push(
      "They perceive the work culture as asking for more imaginative or inventive thinking than they naturally rely on, which may require deliberate experimentation beyond familiar methods.",
    );
  }

  const logicGap = trait.L - job.L;
  if (logicGap >= 4) {
    out.push(
      "Although this person is naturally logical and objective, they feel the need to respond with more emotion and show greater sensitivity at work, typically because the role involves dealing with a variety of people and their personal situations.",
    );
  } else if (job.L - trait.L >= 3) {
    out.push(
      "At work they describe relying on logic and composure even more than in their natural profile, keeping emotional expression tightly managed when pressure or interpersonal friction rises.",
    );
  }

  return out;
}