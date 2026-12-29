import type { PsychometricGuide } from "./shiftFacts";
import type { SummaryPayload, Tier } from "./types";

const P3_SENSITIVE =
  /\b(sensitive|sensitivity|feeling-led|guided by feelings|empathy|emotional responsiveness|heart rather than)\b/i;
const P3_OBJECTIVE =
  /\b(objective|fact-led|factual|logical analysis|reason with their head|head rather than heart|detached|impersonal)\b/i;
const P3_PRACTICAL_OVER_FEELINGS = /\b(practical considerations over feelings|facts over feelings|logic over emotion)\b/i;

const J_MORE_EMOTION =
  /\b(more emotion|greater sensitivity|show greater sensitivity|respond with more emotion|emotional responsiveness|personal feelings|people.{0,40}situations)\b/i;
const J_LESS_SENSITIVITY = /\b(reduced emotional sensitivity|less sensitivity|less emotional|diminished empathy)\b/i;
const J_MORE_DETACHED =
  /\b(more detached|strictly objective|setting personal feelings aside|impersonal|fact-led|factual analysis)\b/i;
const J_TILT_FACTUAL = /\b(tilt.{0,20}factual|favor factual|factual analysis|practical.{0,20}over feelings)\b/i;

function tierOfL(payload: SummaryPayload): Tier {
  return payload.logic.tier;
}

export function validatePage3Logic(traitsText: string, payload: SummaryPayload): string[] {
  const errs: string[] = [];
  const tier = tierOfL(payload);
  if (tier === "high") {
    if (P3_SENSITIVE.test(traitsText) && !P3_OBJECTIVE.test(traitsText)) {
      errs.push(
        "Page 3 Logic: high Logic is objective and fact-led; do not describe them as highly sensitive or feeling-led.",
      );
    }
    if (/\bhigh degree of sensitivity\b/i.test(traitsText)) {
      errs.push("Page 3 Logic: remove phrasing that treats high Logic as sensitivity.");
    }
  }
  if (tier === "low") {
    if (
      (P3_OBJECTIVE.test(traitsText) || P3_PRACTICAL_OVER_FEELINGS.test(traitsText)) &&
      !P3_SENSITIVE.test(traitsText)
    ) {
      errs.push(
        "Page 3 Logic: low Logic is feeling-led and sensitive; do not describe them as favoring facts or logical analysis over feelings.",
      );
    }
    if (/\b(lean toward|tilt toward) logical analysis\b/i.test(traitsText)) {
      errs.push("Page 3 Logic: low Logic cannot be described as leaning toward logical analysis.");
    }
    if (
      /\bbalanced\b/i.test(traitsText) &&
      /\b(logic|decisions?|reason|objectiv|emotion|feel)\b/i.test(traitsText) &&
      !/\bfeeling-led|guided by feelings|sensitive\b/i.test(traitsText)
    ) {
      errs.push(
        'Page 3 Logic: low Logic is feeling-led; do not call Logic "balanced" (reserve balanced for moderate Logic only).',
      );
    }
  }
  return errs;
}

const J_LOGIC_JOB_INVENTED =
  /\b(greater objectivity|adjust(ing)? toward (greater )?objectiv|tilt.{0,24}objectiv|more detached at work|strictly objective at work)\b/i;
const J_LOGIC_JOB_EMOTION_WHEN_NONE =
  /\b(respond with more emotion|greater sensitivity at work|more feeling-led at work)\b/i;

export function validatePage4LogicNoShift(jobText: string, guide: PsychometricGuide): string[] {
  if (guide.page4JobShifts.L.mentionInJobSummary) return [];
  const errs: string[] = [];
  if (J_LOGIC_JOB_INVENTED.test(jobText)) {
    errs.push(
      "Page 4 Logic: Logic did not shift at work — do not describe greater objectivity, detachment, or a Logic adaptation.",
    );
  }
  if (J_LOGIC_JOB_EMOTION_WHEN_NONE.test(jobText)) {
    errs.push("Page 4 Logic: Logic did not shift at work — omit perceived emotion/sensitivity changes.");
  }
  return errs;
}

export function validatePage4Logic(jobText: string, payload: SummaryPayload, guide: PsychometricGuide): string[] {
  const errs: string[] = [...validatePage4LogicNoShift(jobText, guide)];
  const fact = guide.page4JobShifts.L;
  if (!fact.mentionInJobSummary) return errs;

  if (fact.direction === "lower") {
    if (J_LESS_SENSITIVITY.test(jobText) || (J_TILT_FACTUAL.test(jobText) && !J_MORE_EMOTION.test(jobText))) {
      errs.push(
        "Page 4 Logic: Logic dropped at work — they feel more emotion and sensitivity, not reduced sensitivity or a colder factual style.",
      );
    }
    if (J_MORE_DETACHED.test(jobText) && !J_MORE_EMOTION.test(jobText)) {
      errs.push("Page 4 Logic: downward Logic shift means more feeling-led adaptation at work, not greater detachment.");
    }
  } else if (fact.direction === "higher") {
    if (J_MORE_EMOTION.test(jobText) && !J_MORE_DETACHED.test(jobText)) {
      errs.push(
        "Page 4 Logic: Logic rose at work — describe more detachment and objectivity, not increased sensitivity.",
      );
    }
  }
  return errs;
}