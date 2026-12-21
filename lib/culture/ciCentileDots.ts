import type { TraitAxis } from "./types";

/** Inclusive [min, max] raw counts for each dot 0–10. From CI reconstruction PDF §5.6 (survey / ideal job norms). */
type Ranges = ([number, number] | null)[];

const SURVEY: Record<"A" | "B" | "C" | "D" | "I", Ranges> = {
  A: [
    null,
    [0, 1],
    [2, 4],
    [5, 6],
    [7, 9],
    [10, 11],
    [12, 14],
    [15, 16],
    [17, 19],
    [20, 21],
    null,
  ],
  B: [
    null,
    [0, 2],
    [3, 4],
    [5, 7],
    [8, 10],
    [11, 12],
    [13, 15],
    [16, 18],
    [19, 21],
    [22, 23],
    null,
  ],
  C: [
    null,
    [0, 0],
    [1, 2],
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [11, 12],
    [13, 14],
    [15, 17],
    [18, 19],
  ],
  D: [
    null,
    [0, 1],
    [2, 4],
    [5, 8],
    [9, 11],
    [12, 14],
    [15, 18],
    [19, 21],
    [22, 24],
    [25, 28],
    [29, 34],
  ],
  I: [
    null,
    [0, 2],
    [3, 5],
    [6, 7],
    [8, 10],
    [11, 13],
    [14, 16],
    [17, 19],
    [20, 22],
    [23, 23],
    null,
  ],
};

const JOB: Record<"A" | "B" | "C" | "D" | "I", Ranges> = {
  A: [
    null,
    [0, 0],
    [1, 3],
    [4, 5],
    [6, 8],
    [9, 10],
    [11, 13],
    [14, 16],
    [17, 18],
    [19, 21],
    null,
  ],
  B: [
    null,
    [0, 0],
    [1, 2],
    [3, 5],
    [6, 7],
    [8, 10],
    [11, 12],
    [13, 15],
    [16, 17],
    [18, 20],
    [21, 23],
  ],
  C: [
    null,
    null,
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [8, 9],
    [10, 11],
    [12, 13],
    [14, 15],
    [16, 19],
  ],
  D: [
    null,
    [0, 1],
    [2, 5],
    [6, 8],
    [9, 11],
    [12, 15],
    [16, 18],
    [19, 21],
    [22, 25],
    [26, 28],
    [29, 34],
  ],
  I: [
    null,
    [0, 1],
    [2, 4],
    [5, 7],
    [8, 10],
    [11, 13],
    [14, 15],
    [16, 18],
    [19, 21],
    [22, 23],
    null,
  ],
};

export function centileDot(
  axis: Exclude<TraitAxis, "L">,
  raw: number,
  section: "survey" | "job",
): number {
  if (raw <= 0) return 0;
  const table = section === "survey" ? SURVEY[axis] : JOB[axis];
  for (let dot = 1; dot <= 10; dot++) {
    const band = table[dot];
    if (band && raw >= band[0] && raw <= band[1]) return dot;
  }
  return 10;
}