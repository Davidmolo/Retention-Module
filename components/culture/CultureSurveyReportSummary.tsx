"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { cultureEnergyUtilization } from "@/lib/culture/energyUtilization";
import { surveyDisplayId } from "@/lib/culture/surveyReportMeta";
import { text } from "@/src/constants/text";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import { CultureSection } from "./ui";

function display(v: string | null | undefined) {
  const t = v?.trim();
  return t ? t : "Not provided";
}

export function CultureSurveyReportSummary({ survey }: { survey: CultureSurveySession }) {
  const name = [survey.firstName, survey.lastName].filter(Boolean).join(" ");
  const surveyId = surveyDisplayId(survey);
  const pattern = survey.patternLabel ?? "—";
  const energy = cultureEnergyUtilization(
    survey.traitScores?.EU,
    survey.jobScores?.EU,
  );
  const energyLabel = energy
    ? text.culture.energyUtilizationStatus[energy.status]
    : null;

  return (
    <CultureSection title="Report header">
      <h3 className="text-base font-semibold text-foreground">{name || "—"}</h3>
      <div className="mt-2 flex items-center justify-between gap-3 rounded-md bg-[#e8eef8] px-3 py-2 text-sm">
        <span className="font-semibold text-foreground">{pattern}</span>
        <span className="text-muted-foreground">Survey ID: {surveyId}</span>
      </div>
      <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2 text-sm">
        <div>
          <span className="font-medium text-foreground">Company: </span>
          {survey.companyName ?? "XXII Century, Inc."}
        </div>
        <div>
          <span className="font-medium text-foreground">Date: </span>
          {formatCultureDate(survey.completedAt) || "Not provided"}
        </div>
        <div>
          <span className="font-medium text-foreground">Email: </span>
          {display(survey.email)}
        </div>
        <div>
          <span className="font-medium text-foreground">Phone: </span>
          {display(survey.phone)}
        </div>
        <div>
          <span className="font-medium text-foreground">Job title: </span>
          {display(survey.jobTitle)}
        </div>
        <div>
          <span className="font-medium text-foreground">Survey type: </span>
          {survey.surveyType ?? "General"}
        </div>
        <div>
          <span className="font-medium text-foreground">Location: </span>
          {survey.locationLabel ?? "Not provided"}
        </div>
        <div>
          <span className="font-medium text-foreground">Administered by: </span>
          {display(survey.administeredBy)}
        </div>
      </div>
      <div className="mt-3 text-xs text-muted-foreground">
        Resume: {survey.hasResume ? "Yes" : "No"} · Referrer: {survey.referrer ?? "Not provided"}
        {survey.jobPatternLabel && survey.jobPatternLabel !== survey.patternLabel
          ? ` · Job pattern: ${survey.jobPatternLabel}`
          : ""}
        {energy ? (
          <>
            {" · "}
            {text.culture.energyUtilizationLabel}: {energy.percent}%
            {energyLabel ? ` (${energyLabel})` : ""}
          </>
        ) : null}
      </div>
    </CultureSection>
  );
}