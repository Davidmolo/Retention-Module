import { nuanceOf } from "./flavors";
import type { Band, SummaryPayload, Tier } from "./types";

const isHigh = (b: Band) => b === "strongHigh" || b === "moderateHigh";
const isLow = (b: Band) => b === "strongLow" || b === "moderateLow";
const tierLow = (t: Tier) => t === "low";
const tierHigh = (t: Tier) => t === "high";
const isStrong = (b: Band) => b === "strongHigh" || b === "strongLow";
const has = (tags: string[], ...t: string[]) => t.some((x) => tags.includes(x));

function autonomyParas(p: SummaryPayload): string[] {
  const a = p.traits.A;
  const d = p.traits.D;
  const n = a.nuance;
  if (p.flatProfile) {
    return [
      "This person adapts their approach to the situation: they can take the lead and make decisions when needed, and they are equally comfortable cooperating, supporting others, and sharing ownership.",
    ];
  }
  if (isHigh(a.band)) {
    const risk = has(n, "riskTaking");
    const lead = has(n, "confidence") ? "Confident and self-assured, this person" : "Self-directed and decisive, this person";
    const first = risk
      ? `${lead} approaches problems head-on and is willing to take calculated risks, accepting responsibility for how those risks turn out.`
      : `${lead} prefers to take ownership of problems and to decide how they are handled, accepting responsibility for the outcome.`;
    const detail = isLow(d.band)
      ? " When several paths are available, they see the options clearly and tend to choose decisively, without getting caught up in the finer details."
      : "";
    const second =
      (risk ? "Challenges energize them, and they are " : "They are ") +
      "comfortable stepping into a position of authority when action is needed. They may find it difficult to thrive in an environment governed by rigid rules or close supervision." +
      (has(n, "conviction")
        ? " Although they are open to hearing other viewpoints, they hold firm convictions that others will find hard to change."
        : "");
    return isStrong(a.band) ? [first + detail, second] : [first + detail + " " + second];
  }
  if (isLow(a.band)) {
    const assertive = has(n, "authority", "conviction", "confidence", "riskTaking", "selfDirected");
    if (assertive && a.centerDelta >= -0.5) {
      return [
        "This person can speak up and hold their ground when the stakes matter, bringing quiet self-confidence and determination while still working smoothly with a team. They prefer to work with others rather than dominate every decision, and they do their best work when expectations are clear and the team can align before acting.",
      ];
    }
    return [
      "This person is naturally cooperative and supportive, and prefers to work with others rather than push a personal agenda. They are comfortable taking direction and sharing ownership of decisions, and they tend to seek agreement before acting. They are unlikely to challenge authority openly, and they do their best work when expectations are clear and the team is aligned.",
    ];
  }
  return [
    "This person shows a balanced drive to take charge. They can step forward and lead when a decision is needed without feeling the need to control every call, and they are comfortable supporting others when that serves the team better.",
  ];
}

function pacePara(p: SummaryPayload): string {
  const c = p.traits.C;
  const n = c.nuance;
  const paceTier = c.dotTier ?? "moderate";
  if (p.flatProfile) {
    return "Their preferred pace is adaptable: they can keep a steady rhythm on routine work and can also move quickly when deadlines or changing priorities demand it.";
  }
  if (isHigh(c.band) || tierHigh(paceTier)) {
    const calm = has(n, "calm", "patient", "steady") ? "Calm and even-tempered, this person" : "This person";
    return `${calm} prefers a steady, consistent pace and is comfortable with routine and predictability. They tend to stay focused on one task until it is finished rather than switching quickly between activities, and they work best when priorities change gradually. Sudden pressure or frequent interruptions can unsettle them, so they do their best work in a stable, well-planned setting.`;
  }
  if (isLow(c.band) || tierLow(paceTier)) {
    return "This person prefers to start and complete tasks in quick succession. They enjoy variety, work well under pressure, and are comfortable with tight timelines. Being placed in a role that demands slow, methodical work is likely to frustrate them and may lead to restlessness or resistance. They perform best when priorities are clear, whether set for them or by them, and they enjoy solving a problem and then moving on to the next one.";
  }
  return "This person keeps a moderate pace on routine work and can speed up when deadlines or changing priorities demand it. They adjust tempo to the task without needing constant urgency or extreme patience.";
}

function socialPara(p: SummaryPayload): string {
  const b = p.traits.B;
  const c = p.traits.C;
  const n = b.nuance;
  if (p.flatProfile) {
    return "Socially, they can engage and persuade others when a situation calls for it and are equally comfortable working quietly and focusing on the task and the facts.";
  }
  if (isHigh(b.band)) {
    const lead = has(n, "warm", "outgoing") ? "Personable and engaging, they" : "Outgoing and comfortable with people, they";
    let s = `${lead} communicate mainly through persuasion and broad concepts, though they can be specific when the situation calls for it.`;
    if (isLow(c.band)) {
      s +=
        " They like variety in their work, yet they can stay focused on repetitive tasks for short stretches without losing interest. They may appear cooperative in most situations, but they can act with greater speed and urgency when the work calls for it.";
    } else {
      s +=
        " They read social cues quickly and adjust their tone to keep others engaged. They still prefer persuasion and ideas over dense technical detail when they can choose.";
    }
    return s;
  }
  if (isLow(b.band)) {
    return "Reserved and task-focused, this person communicates in a factual, straightforward way and prefers specifics and evidence over persuasion or small talk. They tend to build trust through competence and consistency rather than through social rapport, and they are comfortable working independently for long stretches.";
  }
  return "This person engages and persuades when a situation calls for it and is equally comfortable working quietly with a task-focused, factual style. They do not depend on constant social performance.";
}

function conformityPara(p: SummaryPayload): string {
  const d = p.traits.D;
  const a = p.traits.A;
  const n = d.nuance;
  if (p.flatProfile) {
    return "Their approach to detail and structure is likewise flexible: they can follow procedures carefully when accuracy matters and work loosely when the situation allows.";
  }
  if (isLow(d.band)) {
    let s =
      "They would rather hand off the completion of tasks to others, though they are capable of giving detail some limited attention.";
    if (isHigh(a.band)) {
      s += " At times stubborn, they stay focused on their own priorities and may push back against anything that stands in the way.";
    }
    s += " They prefer a flexible, loosely structured setting to one that is tightly organized.";
    return s;
  }
  if (isHigh(d.band)) {
    const lead = has(n, "precise", "thorough") ? "Precise and thorough, this person" : "This person";
    return `${lead} pays close attention to detail and likes work to be done accurately and completely. They value clear procedures, standards, and follow-through, and they are most comfortable when expectations are well defined. They prefer an organized, structured setting and may find loosely governed environments frustrating.`;
  }
  return "This person follows procedures carefully when accuracy matters and can work flexibly when the situation allows. They balance structure with practicality as demands change.";
}

function energyPara(p: SummaryPayload): string {
  switch (p.energy.tier) {
    case "high":
      return "Their behavioral flexibility is high. They bring considerable drive and stamina, can adapt their style to different demands, and can sustain that adjustment for extended periods without tiring easily.";
    case "low":
      return "Their behavioral flexibility is limited. They have a focused reserve of energy and tend to stay close to their natural style. They can adjust for brief periods, but sustained behavior modification, especially under several pressures at once, is likely to tire them quickly.";
    default:
      return "Their behavioral flexibility is moderate. They tend to gravitate toward roles that draw on their natural strengths, and they can step outside their comfort zone for brief periods. If they must keep up that adjustment for a long time, especially when several pressures are present at once, it is likely to wear on them.";
  }
}

function logicPara(p: SummaryPayload): string {
  switch (p.logic.tier) {
    case "high":
      return "This person does not readily share their feelings and prefers to reason with their head rather than their heart. Keeping some emotional distance does not mean they are unaware of what is happening or of how others feel; rather, they set emotions aside so they can think more clearly.";
    case "low":
      return "This person is guided strongly by feelings and is sensitive to the emotions and personal situations of those around them. They tend to weigh how a decision will affect people, and they may find it hard to stay detached when emotions run high.";
    default:
      return "This person balances logic and empathy when making decisions. They can weigh facts objectively while still taking people's feelings and circumstances into account.";
  }
}

function ingenuityPara(p: SummaryPayload): string {
  const i = p.ingenuity;
  if (i.tier === "low") {
    return "This person is practical and grounded in their thinking, preferring proven methods and tangible results over untested ideas. They are most comfortable improving what already works rather than experimenting with unfamiliar approaches.";
  }
  const curious = has(nuanceOf(i.s1Words), "curious", "inventive");
  const lead = curious
    ? "They are capable of imaginative thinking and are open to new ideas and approaches."
    : "They are open to new ideas and can approach problems in inventive ways.";
  return `${lead} This ability should be encouraged, as otherwise they may fall back on familiar or routine responses. Their ingenuity tends to grow with experience and education.`;
}

function closingPara(p: SummaryPayload): string {
  const a = p.traits.A;
  const b = p.traits.B;
  const c = p.traits.C;
  const d = p.traits.D;
  if (p.flatProfile) {
    return "Overall, this person shows a flexible, situational style without one dominant extreme. Role fit will depend more on the specific duties, pace, and culture of the position than on any single strong tendency.";
  }
  if (isLow(d.band) && (isHigh(a.band) || isHigh(b.band))) {
    let s = "Overall, this person is a generalist who may steer clear of detail by delegating it to others.";
    if (isHigh(a.band)) s += " Naturally decisive, they can come across as impulsive or fearless.";
    s +=
      " Because finishing and closing out every detail is not a consistent priority for them, they benefit from working alongside someone with stronger follow-through.";
    return s;
  }
  const key = p.profilePattern?.toLowerCase().replace(/\s+/g, "_") ?? "";
  if (key === "technical_expert" || key === "technical expert") {
    return "Overall, this person brings deep technical mastery, independent problem-solving, and high-precision execution. They are most effective where expertise, sound judgment, and careful work matter more than breadth of persuasion or constant urgency.";
  }
  if (isHigh(d.band) && (isLow(a.band) || isLow(b.band))) {
    return "Overall, this person is a specialist who takes pride in careful, accurate work and prefers clear expectations. They are dependable on tasks that require precision and follow-through, and they do best in roles where quality matters more than speed or persuasion.";
  }
  if (isHigh(d.band) && isHigh(a.band)) {
    return "Overall, this person is an independent, exacting problem solver who wants both the freedom to decide and the standards to do the work properly. They hold themselves and others to high expectations and may grow impatient with loose processes or unclear ownership.";
  }
  if (isHigh(c.band) && isLow(a.band)) {
    return "Overall, this person is a steady, reliable contributor who values consistency and cooperation. They do their best work in stable roles with clear expectations, where patience and dependability are assets.";
  }
  if (key === "craftsman") {
    return "Overall, this person is a patient, thorough craftsperson who values quality, routine, and getting the work right. They perform best where expectations are steady, detail matters, and they can focus without constant disruption.";
  }
  return `Overall, this person's natural profile${p.profilePattern ? ` (${p.profilePattern})` : ""} is best matched to roles that let these tendencies work in their favor. As with any profile, fit depends on how well the pace, structure, and culture of the position suit the way this person naturally operates.`;
}

/** V12 §2.3.1 — one fallback paragraph per planned trait id. */
export function fallbackTraitParagraphById(id: string, p: SummaryPayload): string {
  switch (id) {
    case "autonomy":
      return autonomyParas(p).join(" ");
    case "pace":
      return pacePara(p);
    case "social":
      return socialPara(p);
    case "detail":
      return conformityPara(p);
    case "energy":
      return energyPara(p);
    case "logic":
      return logicPara(p);
    case "ingenuity":
      return ingenuityPara(p);
    case "overall":
      return closingPara(p);
    default:
      return "";
  }
}

export function fallbackTraitsSummary(p: SummaryPayload): string[] {
  return [
    ...autonomyParas(p),
    pacePara(p),
    socialPara(p),
    conformityPara(p),
    energyPara(p),
    logicPara(p),
    ingenuityPara(p),
    closingPara(p),
  ];
}