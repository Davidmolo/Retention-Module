"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureSection } from "./ui";

function NarrativeBlock({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="space-y-5 text-sm leading-7 text-muted-foreground">
      {paragraphs.map((p) => (
        <p key={p.slice(0, 64)}>{p}</p>
      ))}
    </div>
  );
}

export function CultureSurveyNarrativeSections({ survey }: { survey: CultureSurveySession }) {
  const copy = text.culture.surveyReport;
  const traits = survey.traitsSummary;
  const job = survey.jobBehaviorSummary;

  if (!traits?.length || !job?.length) {
    return (
      <CultureSection title={copy.traitsSummaryTitle}>
        <p className="text-sm text-muted-foreground">
          Summary text is generated when the survey is submitted. Re-open after completion or download the PDF report.
        </p>
      </CultureSection>
    );
  }

  const sourceLabel =
    survey.narrativeSource === "grok"
      ? copy.narrativeSourceGrok
      : survey.narrativeSource === "fallback"
        ? copy.narrativeSourceFallback
        : null;

  return (
    <>
      {sourceLabel ? (
        <CultureSection title={copy.narrativeSourceSectionTitle}>
          <p className="text-sm font-medium text-foreground">{sourceLabel}</p>
          {survey.narrativeSource === "fallback" && survey.narrativeFallbackReason ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              {copy.narrativeFallbackReasonLabel}: {survey.narrativeFallbackReason}
            </p>
          ) : null}
        </CultureSection>
      ) : null}
      <CultureSection title={copy.traitsSummaryTitle}>
        <NarrativeBlock paragraphs={traits} />
      </CultureSection>
      <CultureSection title={copy.jobSummaryTitle}>
        <NarrativeBlock paragraphs={job} />
      </CultureSection>
    </>
  );
}