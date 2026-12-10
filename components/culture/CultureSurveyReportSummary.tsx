"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { surveyDisplayId } from "@/lib/culture/surveyReportMeta";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import { CultureSection } from "./ui";

function display(v: string | null | undefined) {
  const t = v?.trim();
  return t ? t : "Not provided";
}

export function CultureSurveyReportSummary({ survey }: { survey: CultureSurveySession }) {
  const name = [survey.firstName, survey.lastName].filter(Boolean).join(" ");
  return (
    <CultureSection title="Report header (survey taker view)">
      <CultureDetailGrid>
        <CultureDetailRow label="Company" value={survey.companyName ?? "XXII Century, Inc."} />
        <CultureDetailRow label="Date" value={formatCultureDate(survey.completedAt)} />
        <CultureDetailRow label="Email" value={display(survey.email)} />
        <CultureDetailRow label="Phone" value={display(survey.phone)} />
        <CultureDetailRow label="Job title" value={display(survey.jobTitle)} />
        <CultureDetailRow label="Location" value={survey.locationLabel ?? "Not provided"} />
        <CultureDetailRow label="Survey type" value={survey.surveyType ?? "General"} />
        <CultureDetailRow label="Administered by" value={display(survey.administeredBy)} />
        <CultureDetailRow label="Name" value={name || "—"} />
        <CultureDetailRow
          label="Pattern"
          value={
            survey.patternLabel
              ? `${survey.patternLabel}${survey.jobPatternLabel && survey.jobPatternLabel !== survey.patternLabel ? ` / Job: ${survey.jobPatternLabel}` : ""}`
              : "—"
          }
        />
        <CultureDetailRow label="Survey ID" value={surveyDisplayId(survey)} />
        <CultureDetailRow label="Resume" value={survey.hasResume ? "Yes" : "No"} />
        <CultureDetailRow label="Referrer" value={survey.referrer ?? "Not provided"} />
      </CultureDetailGrid>
    </CultureSection>
  );
}