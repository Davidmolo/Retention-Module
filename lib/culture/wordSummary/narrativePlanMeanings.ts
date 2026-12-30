/** V12 §3.3 — intensity baked into Page 3 meanings (no separate strength field for Grok). */
export type Page3Level =
  | "strongHigh"
  | "moderateHigh"
  | "balanced"
  | "moderateLow"
  | "strongLow";

export const PAGE3_ABCD: Record<
  "autonomy" | "pace" | "social" | "detail",
  Record<Page3Level, string>
> = {
  autonomy: {
    strongHigh:
      "Strongly driven to take charge, decide independently, and push toward results.",
    moderateHigh: "Tends to take the lead and make decisions on their own.",
    balanced: "Can lead when needed and is equally comfortable supporting others.",
    moderateLow: "Tends to cooperate and share decisions rather than take charge.",
    strongLow:
      "Strongly prefers a supportive role with shared decisions and clear direction.",
  },
  pace: {
    strongHigh:
      "Strongly prefers a patient, steady pace and finishing one thing at a time.",
    moderateHigh: "Tends to work at a steady, consistent pace.",
    balanced: "Can work quickly or steadily depending on what the task needs.",
    moderateLow: "Tends to work at a brisk pace and enjoys some variety.",
    strongLow:
      "Strongly prefers a fast pace, plenty of variety, and moving on once a problem is solved.",
  },
  social: {
    strongHigh: "Highly outgoing and persuasive, and builds rapport easily.",
    moderateHigh: "Fairly sociable and comfortable persuading others.",
    balanced: "Comfortable with people and also with focused, factual work.",
    moderateLow: "Somewhat reserved and prefers straightforward, factual conversation.",
    strongLow:
      "Very reserved and task-focused, and communicates in a factual, direct way.",
  },
  detail: {
    strongHigh:
      "Highly precise and careful, and strongly values clear procedures and follow-through.",
    moderateHigh: "Fairly careful and likes having clear procedures.",
    balanced: "Follows procedures when accuracy matters and works flexibly otherwise.",
    moderateLow: "Somewhat flexible and prefers the big picture over fine details.",
    strongLow:
      "Strongly big-picture and flexible, prefers loose structure, and may hand off fine details.",
  },
};

export const ENERGY_MEANINGS = {
  high: "Strong stamina, can adapt and keep up that adjustment for long periods.",
  moderate:
    "Can stretch outside their comfort zone for short periods, but long adjustments wear on them.",
  low: "Limited flexibility, stays close to their natural style, and tires if asked to adjust for long.",
} as const;

export const LOGIC_MEANINGS = {
  high:
    "Objective and fact-led; they set feelings aside to think clearly and stay composed when discussions become heated.",
  moderate:
    "Balances facts with people's feelings, and can be firm about facts while remaining considerate.",
  low: "Guided by feelings and sensitive to people's situations.",
} as const;

export const INGENUITY_MEANINGS = {
  high: "Imaginative and inventive, drawn to new ideas.",
  moderate: "Open to new ideas and capable of creative thinking when encouraged.",
  low:
    "Practical and grounded; they prefer proven methods and improving what already works.",
} as const;

/** V13 §2.1.2 — one comparison sentence; no separate "Naturally they…" clause. */
export function jobShiftMeaning(
  topic: string,
  dir: "up" | "down",
  intensity: "somewhat" | "considerably",
): string {
  const i = intensity;
  const table: Record<string, Record<"up" | "down", string>> = {
    autonomy: {
      up: `Feels the role requires them to be ${i} more assertive and self-directed than they naturally are.`,
      down: `Feels the role requires them to be ${i} less assertive and more cooperative than they naturally are.`,
    },
    social: {
      up: `Feels the role requires them to be ${i} more outgoing and persuasive than they naturally are.`,
      down: `Feels the role requires them to be ${i} more factual and less persuasive than they naturally are.`,
    },
    pace: {
      up: `Feels the role requires a ${i} slower, steadier pace than they naturally prefer.`,
      down: `Feels the role requires a ${i} faster, more urgent pace than they naturally prefer.`,
    },
    detail: {
      up: `Feels the role requires ${i} more attention to detail, accuracy, and procedure than they naturally give.`,
      down: `Feels the role requires ${i} less focus on detail and rules and more flexibility than they naturally prefer.`,
    },
    logic: {
      up: `Feels the role requires them to be ${i} more detached and objective than they naturally are.`,
      down: `Feels the role requires ${i} more emotion and sensitivity to people than they naturally show.`,
    },
    ingenuity: {
      up: `Feels the role requires ${i} more inventive thinking than they naturally bring.`,
      down: `Feels the role gives ${i} less room for their inventive thinking than they naturally use.`,
    },
  };
  const row = table[topic];
  if (!row) return "";
  return row[dir];
}

export const ENERGY_SHIFT_UP =
  "Feels the role requires more energy than they naturally use, which can become tiring if it continues.";
export const ENERGY_SHIFT_DOWN =
  "Doesn't feel the role asks them to stretch their energy, so they use less drive than they naturally bring.";

export const AUTONOMY_DOWN_STILL_HIGH =
  "Feels the role requires them to temper their assertiveness, while still remaining strongly self-directed.";