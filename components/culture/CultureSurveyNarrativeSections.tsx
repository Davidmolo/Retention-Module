"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import {
  buildJobBehaviorSummaryContent,
  buildTraitsSummaryContent,
} from "@/lib/culture/reportNarrative";
import { text } from "@/src/constants/text";
import { CultureSection } from "./ui";

function NarrativeBlock({
  title,
  intro,
  body,
}: {
  title: string;
  intro: string[];
  body: string[];
}) {
  return (
    <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
      {intro.map((p) => (
        <p key={p.slice(0, 48)} className="text-foreground/90">
          {p}
        </p>
      ))}
      {body.map((p) => (
        <p key={p.slice(0, 48)}>{p}</p>
      ))}
    </div>
  );
}

export function CultureSurveyNarrativeSections({ survey }: { survey: CultureSurveySession }) {
  if (!survey.traitScores || !survey.jobScores) return null;

  const copy = text.culture.surveyReport;
  const traits = buildTraitsSummaryContent(
    survey.traitScores,
    survey.traitArrow,
    survey.patternLabel ?? "—",
  );
  const job = buildJobBehaviorSummaryContent(
    survey.traitScores,
    survey.jobScores,
    survey.traitArrow,
    survey.jobArrow,
    survey.jobPatternLabel ?? survey.patternLabel ?? "—",
  );

  return (
    <>
      <CultureSection title={copy.traitsSummaryTitle}>
        <NarrativeBlock title={traits.title} intro={traits.intro} body={traits.body} />
      </CultureSection>
      <CultureSection title={copy.jobSummaryTitle}>
        <NarrativeBlock title={job.title} intro={job.intro} body={job.body} />
      </CultureSection>
    </>
  );
}