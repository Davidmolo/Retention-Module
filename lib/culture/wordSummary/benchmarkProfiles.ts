import type { TraitScores } from "../types";

export type BenchmarkProfile = {
  id: string;
  pattern: string;
  s1: TraitScores;
  s2: TraitScores;
  page3: string[];
  page4: string[];
};

/** Scores calibrated to Mantas V11 §7.1 acceptance table (plan descriptors). */
export const BENCHMARK_PROFILES: BenchmarkProfile[] = [
  {
    id: "R11T2",
    pattern: "Persuader",
    s1: { A: 5, B: 5, C: 2, D: 2, L: 9, I: 6, EU: 34 },
    s2: { A: 2, B: 1, C: 5, D: 3, L: 2, I: 2, EU: 25 },
    page3: [
      "Autonomy strong high",
      "Social strong high",
      "Pace strong low",
      "Detail strong low",
      "Energy moderate",
      "Logic high",
      "Ingenuity moderate",
    ],
    page4: [
      "Autonomy down",
      "Social down",
      "Pace up",
      "Detail up",
      "Energy down",
      "Logic down",
      "Ingenuity down",
    ],
  },
  {
    id: "R7T2",
    pattern: "Enterpriser",
    s1: { A: 8, B: 0, C: 1, D: 1, L: 1, I: 2, EU: 22 },
    s2: { A: 7, B: 6, C: 1, D: 1, L: 1, I: 3, EU: 29 },
    page3: [
      "Autonomy strong high",
      "Social strong low",
      "Pace strong low",
      "Detail strong low",
      "Energy low",
      "Logic low",
      "Ingenuity low",
    ],
    page4: [
      "Autonomy down (still high)",
      "Social up",
      "Pace down",
      "Detail down",
      "Energy up",
      "Ingenuity up",
    ],
  },
  {
    id: "R8T1",
    pattern: "Debater",
    s1: { A: 2, B: 5, C: 5, D: 1, L: 8, I: 2, EU: 30 },
    s2: { A: 2, B: 4, C: 4, D: 3, L: 6, I: 3, EU: 22 },
    page3: [
      "Autonomy moderate low",
      "Social strong high",
      "Pace strong high",
      "Detail strong low",
      "Energy moderate",
      "Logic high",
      "Ingenuity low",
    ],
    page4: ["Social down", "Pace down", "Detail up", "Energy down", "Logic down", "Ingenuity up"],
  },
  {
    id: "R9T2",
    pattern: "Specialist",
    s1: { A: 2, B: 1, C: 1, D: 5, L: 4, I: 1, EU: 28 },
    s2: { A: 1, B: 3, C: 3, D: 4, L: 2, I: 0, EU: 28 },
    page3: [
      "Autonomy balanced",
      "Social moderate low",
      "Pace moderate low",
      "Detail strong high",
      "Energy moderate",
      "Logic moderate",
      "Ingenuity low",
    ],
    page4: [
      "Autonomy down",
      "Social up",
      "Pace up",
      "Detail down",
      "Logic down",
      "Ingenuity down",
    ],
  },
  {
    id: "R10T1",
    pattern: "Craftsman",
    s1: { A: 2, B: 2, C: 4, D: 3, L: 2, I: 1, EU: 18 },
    s2: { A: 0, B: 3, C: 4, D: 3, L: 2, I: 3, EU: 18 },
    page3: [
      "Autonomy moderate low",
      "Social moderate low",
      "Pace moderate high",
      "Detail balanced",
      "Energy low",
      "Logic low",
      "Ingenuity low",
    ],
    page4: ["Autonomy down", "Social up", "Ingenuity up"],
  },
  {
    id: "R10T2",
    pattern: "Technical Expert",
    s1: { A: 4, B: 2, C: 2, D: 4, L: 2, I: 5, EU: 20 },
    s2: { A: 2, B: 1, C: 4, D: 2, L: 0, I: 3, EU: 20 },
    page3: [
      "Autonomy moderate high",
      "Social moderate low",
      "Pace moderate low",
      "Detail moderate high",
      "Energy low",
      "Logic low",
      "Ingenuity moderate",
    ],
    page4: ["Autonomy down", "Pace up", "Detail down", "Logic down", "Ingenuity down"],
  },
];