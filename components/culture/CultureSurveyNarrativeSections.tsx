"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import {
  buildJobBehaviorSummaryParagraphs,
  buildTraitsSummaryParagraphs,
} from "@/lib/culture/reportNarrative";
import { CultureSection } from "./ui";

export function CultureSurveyNarrativeSections({ survey }: { survey: CultureSurveySession }) {
  if (!survey.traitScores || !survey.jobScores) return null;

  const traits = buildTraitsSummaryParagraphs(
    survey.traitScores,
    survey.traitArrow,
    survey.patternLabel ?? "—",
  );
  const job = buildJobBehaviorSummaryParagraphs(
    survey.traitScores,
    survey.jobScores,
    survey.traitArrow,
    survey.jobArrow,
    survey.jobPatternLabel ?? survey.patternLabel ?? "—",
  );

  return (
    <>
      <CultureSection title="Traits summary">
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          {traits.map((p) => (
            <p key={p.slice(0, 40)}>{p}</p>
          ))}
        </div>
      </CultureSection>
      <CultureSection title="Job behavior summary">
        <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          {job.map((p) => (
            <p key={p.slice(0, 40)}>{p}</p>
          ))}
        </motion.div>
      </CultureSection>
    </>
  );
}