export type Trait = "A" | "B" | "C" | "D";
export type Scale = Trait | "L" | "I";
export type Band = "strongHigh" | "moderateHigh" | "balanced" | "moderateLow" | "strongLow";
export type Shift = "majorUp" | "mildUp" | "aligned" | "mildDown" | "majorDown";
export type Tier = "low" | "moderate" | "high";

export type SectionScores = {
  A: number;
  B: number;
  C: number;
  D: number;
  L: number;
  I: number;
  eu: number;
};

export type WordsByScale = Record<Scale | "X", string[]>;

export type SurveyResult = {
  profilePattern: string;
  s1: SectionScores;
  s2: SectionScores;
  s1Words: WordsByScale;
  s2Words: WordsByScale;
};

export type TraitSignal = {
  band: Band;
  jobBand: Band;
  /** Survey traits dot minus profile center (section 1). */
  centerDelta: number;
  /** Pace (C) traits paragraph: absolute dot tier on the 0–10 graph (CI report page 3). */
  dotTier?: Tier;
  shift: Shift;
  relativeShift: Shift;
  s1Words: string[];
  s2Words: string[];
  s2Added: string[];
  s2Dropped: string[];
  nuance: string[];
};

export type SummaryPayload = {
  profilePattern: string;
  patternAnchor: { opening: string; closing: string };
  flatProfile: boolean;
  sparseWords: boolean;
  minimalJobShift: boolean;
  traits: Record<Trait, TraitSignal>;
  logic: { tier: Tier; shift: Shift; s1Words: string[]; s2Added: string[]; s2Dropped: string[] };
  ingenuity: { tier: Tier; shift: Shift; s1Words: string[]; s2Added: string[]; s2Dropped: string[] };
  energy: { tier: Tier; shift: "higher" | "steady" | "lower" };
  unscored: { s1: string[]; s2Added: string[]; s2Dropped: string[] };
};

export type NarrativeSummary = {
  traitsSummary: string[];
  jobBehaviorSummary: string[];
};