import type { TraitScores } from "./types";
import type { SurveyReportMeta } from "./surveyReportMeta";

export type SurveyPdfInput = {
  name: string;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  completedAt?: string | null;
  patternLabel?: string | null;
  patternKey?: string | null;
  jobPatternLabel?: string | null;
  jobPatternKey?: string | null;
  traitScores?: TraitScores | null;
  jobScores?: TraitScores | null;
  traitArrow?: number | null;
  jobArrow?: number | null;
  hasResume?: boolean;
  meta: SurveyReportMeta;
  matches?: { positionTitle: string; matchPercent: number }[];
  traitsSummaryParagraphs?: string[];
  jobBehaviorSummaryParagraphs?: string[];
  section1WordIds?: string[];
  section2WordIds?: string[];
};

export { buildSurveyPdf } from "./pdf/surveyPdfRedesign";