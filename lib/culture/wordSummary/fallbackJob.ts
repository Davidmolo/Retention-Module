import { center } from "./payload";
import type { Band, Shift, SummaryPayload, Trait, TraitSignal } from "./types";

const isHigh = (b: Band) => b === "strongHigh" || b === "moderateHigh";
const up = (s: Shift) => s === "majorUp" || s === "mildUp";
const down = (s: Shift) => s === "majorDown" || s === "mildDown";
const STRESS_WORD = /\b(anxious|tense|frustrated|impatient|irritated|nervous)\b/i;
const addedEmotionalFriction = (words: string[]) => words.some((w) => STRESS_WORD.test(w));

type Change = { key: Trait; size: number; text: string[] };
const ORDER: Trait[] = ["B", "C", "D", "A"];

function traitChange(p: SummaryPayload, t: Trait): Change | null {
  const s: TraitSignal = p.traits[t];
  const sig = s.relativeShift;
  if (sig === "aligned") return null;
  const abs = Math.abs(p.s2[t] - center(p.s2) - (p.s1[t] - center(p.s1)));
  const size = abs >= 2 ? 2 : 1;
  const big = abs >= 2 ? "considerably " : "somewhat ";
  if (t === "A") {
    const holdBack =
      "Because of the work environment, this person is holding back some of their natural drive to take charge. They appear to feel that the role calls for more cooperation, deference, and shared decision-making than comes naturally to them.";
    const stepBack =
      "Because of the work environment, this person appears to be stepping even further back into a supportive, collaborative role than comes naturally. They feel the culture calls for less initiative and more shared ownership than they would otherwise show.";
    return {
      key: t,
      size,
      text: [
        down(sig)
          ? isHigh(s.band)
            ? holdBack
            : stepBack
          : `This person feels the role calls for them to be ${big}more assertive and self-directed than comes naturally. They appear to believe they must take more initiative, push decisions forward, and accept more personal responsibility at work.`,
      ],
    };
  }
  if (t === "B") {
    return {
      key: t,
      size,
      text: [
        down(sig)
          ? "Because of the work environment, this person is communicating in a more factual and less persuasive way than comes naturally to them. This shift typically reflects a greater focus on the technical, concrete, and tangible parts of their responsibilities. They may rely on precision and evidence more than charm when the role demands it."
          : `This person feels the role calls for them to be ${big}more outgoing and persuasive than comes naturally. They appear to believe that building relationships and influencing others through conversation is an important part of the job.`,
      ],
    };
  }
  if (t === "C") {
    if (up(sig)) {
      return {
        key: t,
        size,
        text: [
          "They feel that the job calls for a slower, steadier, and more methodical pace than comes naturally. They may see many parts of their assignments as repetitive and routine, and sustaining that deliberate tempo over time may feel tiresome.",
        ],
      };
    }
    return {
      key: t,
      size,
      text: [
        "They feel that the job calls for a faster, more urgent pace than comes naturally to them. They appear to believe they must respond quickly, juggle changing priorities, and work under tighter timelines.",
      ],
    };
  }
  if (up(sig)) {
    return {
      key: t,
      size,
      text: [
        `The work environment is perceived as requiring stronger attention to detail, structure, and follow-through than comes naturally. This person feels they must be ${big}more detail-oriented and precise, with greater concern for accuracy, procedure, and completeness.`,
      ],
    };
  }
  return {
    key: t,
    size,
    text: [
      "This person feels the role calls for less emphasis on detail, rules, and procedure than comes naturally to them. They appear to believe they must be more flexible, tolerate more ambiguity, and focus more on the big picture.",
    ],
  };
}

const ALIGNED_FILL = [
  "Taken together, these adjustments describe how this person believes they must behave to meet the expectations of their current work environment. Comparing those demands with their natural style can help explain any stress or friction they may feel in the role.",
  "For the hiring manager, the key question is whether the position being filled asks for similar adjustments. Fit should be judged against the actual duties, pace, and culture of the role.",
];

const JOB_ID_TO_TRAIT: Record<string, Trait> = {
  autonomy: "A",
  social: "B",
  pace: "C",
  detail: "D",
};

/** V12 §2.3.1 / V13 §5.5 — fallback text for one planned Page 4 paragraph id. */
export function fallbackJobParagraphById(
  id: string,
  p: SummaryPayload,
  overallMeaning?: string,
): string {
  if (id === "overall") {
    return overallMeaning ?? ALIGNED_FILL[0];
  }
  if (id === "energy") {
    if (p.energy.shift === "lower") {
      return "They are drawing on less energy at work than is typical for them. They do not see a need to stretch their energy any further in how they view their current work environment.";
    }
    if (p.energy.shift === "higher") {
      return "They are drawing on more energy at work than is typical for them, which suggests they feel the need to stretch themselves to meet the demands of the role. If that extra effort continues for a long time, it may become tiring.";
    }
    return ALIGNED_FILL[0];
  }
  if (id === "ingenuity") {
    if (down(p.ingenuity.shift)) {
      return "They are not using their natural level of ingenuity in this work setting. Over time, that can leave them feeling underused. It may also affect their morale if the role stays narrowly routine.";
    }
    if (up(p.ingenuity.shift)) {
      return "They appear to feel the need to be more inventive and open to new approaches at work than comes naturally. This can be stimulating, but it may also feel uncomfortable if sustained.";
    }
    return ALIGNED_FILL[0];
  }
  if (id === "logic") {
    const l = p.logic;
    if (down(l.shift)) {
      const friction =
        l.s2Added.length > 0 && addedEmotionalFriction(l.s2Added)
          ? " The change may also reflect some emotional friction as they navigate people and expectations at work."
          : "";
      return (
        (l.tier === "high" ? "Although this person is naturally logical and objective, they feel" : "This person feels") +
        " the need to respond with more emotion and show greater sensitivity at work, typically because the role involves dealing with a variety of people and their personal situations." +
        (friction ||
          (l.tier === "high"
            ? " That adjustment can feel demanding when they would naturally rely on facts and objectivity first."
            : " That adjustment can feel demanding when they must read people and respond with more feeling than comes naturally to them."))
      );
    }
    if (up(l.shift)) {
      return (
        (l.tier === "low" ? "Although this person is naturally guided by feelings and empathy, they feel" : "This person feels") +
        " the need to be more detached and strictly objective at work, setting personal feelings aside to focus on facts and outcomes. They may see this as necessary even when it feels impersonal."
      );
    }
    return ALIGNED_FILL[0];
  }
  const t = JOB_ID_TO_TRAIT[id];
  if (t) {
    const c = traitChange(p, t);
    if (c) return c.text.join(" ");
  }
  return ALIGNED_FILL[0];
}

export function fallbackJobBehaviorSummary(p: SummaryPayload): string[] {
  if (p.minimalJobShift) {
    return [
      "Overall, this person appears to feel that their natural style already fits what the role asks of them. There is little sign that they believe they must change how they lead, communicate, pace their work, or handle detail.",
      "Their energy at work is close to what is typical for them, which suggests they do not feel stretched or held back by the current work environment.",
      "Their approach to decisions and problem-solving at work also appears to match their natural style. Where natural tendencies and perceived job demands align this closely, stress from adapting to the role is less likely.",
      "For the hiring manager, this means the Traits Summary is a good guide to how this person is likely to behave in the position, provided the role itself remains similar to the one they described.",
      "As always, fit should be judged against the actual duties, pace, and culture of the position being filled.",
    ];
  }

  let changes = ORDER.map((t) => traitChange(p, t)).filter((c): c is Change => c !== null);
  changes.sort((x, y) => y.size - x.size);

  const tail: { key: string; text: string }[] = [];
  if (p.energy.shift === "lower") {
    tail.push({
      key: "EU",
      text: "They are drawing on less energy at work than is typical for them. They do not see a need to stretch their energy any further in how they view their current work environment.",
    });
  } else if (p.energy.shift === "higher") {
    tail.push({
      key: "EU",
      text: "They are drawing on more energy at work than is typical for them, which suggests they feel the need to stretch themselves to meet the demands of the role. If that extra effort continues for a long time, it may become tiring.",
    });
  }

  const ish = p.ingenuity.shift;
  if (down(ish)) {
    tail.push({
      key: "I",
      text: "They are not using their natural level of ingenuity in this work setting. Over time, that can leave them feeling underused. It may also affect their morale if the role stays narrowly routine.",
    });
  } else if (up(ish)) {
    tail.push({
      key: "I",
      text: "They appear to feel the need to be more inventive and open to new approaches at work than comes naturally. This can be stimulating, but it may also feel uncomfortable if sustained.",
    });
  }

  const l = p.logic;
  if (down(l.shift)) {
    const friction = l.s2Added.length > 0 && addedEmotionalFriction(l.s2Added)
      ? " The change may also reflect some emotional friction as they navigate people and expectations at work."
      : "";
    tail.push({
      key: "L",
      text:
        (l.tier === "high" ? "Although this person is naturally logical and objective, they feel" : "This person feels") +
        " the need to respond with more emotion and show greater sensitivity at work, typically because the role involves dealing with a variety of people and their personal situations." +
        (friction ||
          (l.tier === "high"
            ? " That adjustment can feel demanding when they would naturally rely on facts and objectivity first."
            : " That adjustment can feel demanding when they must read people and respond with more feeling than comes naturally to them.")),
    });
  } else if (up(l.shift)) {
    tail.push({
      key: "L",
      text:
        (l.tier === "low" ? "Although this person is naturally guided by feelings and empathy, they feel" : "This person feels") +
        " the need to be more detached and strictly objective at work, setting personal feelings aside to focus on facts and outcomes. They may see this as necessary even when it feels impersonal.",
    });
  }

  const build = (cs: Change[]) => [...cs.flatMap((c) => c.text), ...tail.map((x) => x.text)];

  let paras = build(changes);
  while (paras.length > 8) {
    const ai = changes.findIndex((c) => c.key === "A");
    if (ai >= 0) {
      changes.splice(ai, 1);
      paras = build(changes);
      continue;
    }
    const split = changes.find((c) => c.text.length >= 2);
    if (split) {
      split.text = [split.text.join(" ")];
      paras = build(changes);
      continue;
    }
    if (changes.length) {
      changes.pop();
      paras = build(changes);
      continue;
    }
    paras.pop();
  }
  if (paras.length < 5 && p.energy.shift === "steady") {
    paras.push(
      "Their energy at work is close to what is typical for them. That suggests their effort level feels sustainable in the current work environment.",
    );
  }
  if (paras.length < 5) {
    paras.push(ALIGNED_FILL[0]);
  }
  paras.push(fallbackJobOverall(p));
  return paras;
}

const BIGGEST_LABEL: Record<string, { up: string; down: string }> = {
  A: { up: "taking more of a lead", down: "being less assertive and more cooperative" },
  B: { up: "being more outgoing and persuasive", down: "being more factual and less persuasive" },
  C: { up: "slowing to a steadier pace", down: "moving to a faster pace" },
  D: { up: "paying more attention to detail and procedure", down: "focusing less on detail and rules" },
  L: { up: "becoming more detached and objective", down: "showing more emotion and sensitivity to people" },
  I: { up: "using more inventive thinking", down: "having less room for inventive thinking" },
};

function shiftDir(sig: Shift): "up" | "down" | null {
  if (up(sig)) return "up";
  if (down(sig)) return "down";
  return null;
}

/** V19 §3.1 — fallback Page 4 must end with the overall / biggest-change paragraph. */
export function fallbackJobOverall(p: SummaryPayload): string {
  const rows: { id: string; abs: number; dir: "up" | "down" }[] = [];
  for (const t of ["A", "B", "C", "D"] as Trait[]) {
    const dir = shiftDir(p.traits[t].relativeShift);
    if (dir) {
      rows.push({
        id: t,
        abs: Math.abs(p.s2[t] - center(p.s2) - (p.s1[t] - center(p.s1))),
        dir,
      });
    }
  }
  const logicDir = shiftDir(p.logic.shift);
  if (logicDir) rows.push({ id: "L", abs: Math.abs(p.s2.L - p.s1.L), dir: logicDir });
  const ingDir = shiftDir(p.ingenuity.shift);
  if (ingDir) rows.push({ id: "I", abs: Math.abs(p.s2.I - p.s1.I), dir: ingDir });
  rows.sort((a, b) => b.abs - a.abs);
  const top = rows[0];
  if (!top) {
    return "They feel their natural style already fits what the role asks, without major adjustments.";
  }
  const label = BIGGEST_LABEL[top.id]?.[top.dir];
  const biggest = label ? `The biggest change is ${label}.` : "";
  return `${biggest} The role asks for some changes from how they naturally work. Keeping them up may take steady effort.`.trim();
}