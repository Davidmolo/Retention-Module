"use client";

import { useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import { isTestSubmission } from "@/lib/culture/wordSummary/testSubmission";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { formatBirthLabel } from "@/lib/culture/intake";
import type { CultureSurveySession } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import { CultureSurveyNarrativeSections } from "./CultureSurveyNarrativeSections";
import { CultureSurveyReportSummary } from "./CultureSurveyReportSummary";
import { CiTraitProfileChart } from "./CiTraitProfileChart";
import { IdealTraitSparkline } from "./TraitChart";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  culturePageStackClass,
  CultureBackLink,
  CultureBrandLink,
  CultureCard,
  CultureSection,
  CultureStatusBadge,
} from "./ui";

export function CultureSurveyDetailPanel({ id }: { id: string }) {
  const [survey, setSurvey] = useState<CultureSurveySession | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const copy = text.culture.surveyReport;

  const reload = () => cultureApi<CultureSurveySession>(`/api/culture/surveys/${id}`).then(setSurvey);

  useEffect(() => {
    void reload();
  }, [id]);

  async function regenerateSummary(forceFallback = false) {
    setRegenerating(true);
    try {
      await cultureApi(`/api/culture/surveys/${id}/regenerate-summary`, {
        method: "POST",
        body: JSON.stringify({ forceFallback }),
      });
      await reload();
    } finally {
      setRegenerating(false);
    }
  }

  if (!survey) {
    return <div className="xxii-card xxii-skeleton h-56 rounded-lg" />;
  }

  const name = [survey.firstName, survey.lastName].filter(Boolean).join(" ");
  const subtitle = [
    survey.externalId,
    survey.importSource === "culture_index" ? "Applicant (imported)" : "Applicant survey",
    survey.completedAt ? formatCultureDate(survey.completedAt) : null,
  ]
    .filter(Boolean)
    .join(" | ");

  return (
    <div className={culturePageStackClass}>
      <CultureBackLink href="/culture/surveys">{text.culture.backSurveys}</CultureBackLink>

      <CultureCard className="p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight">{name || "Survey"}</h2>
              {survey.patternLabel ? (
                <span className="rounded-full bg-[var(--xxii-blue-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--xxii-blue)]">
                  {survey.patternLabel}
                </span>
              ) : null}
            </div>
            {subtitle ? (
              <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <CultureStatusBadge status={survey.status === "complete" ? "complete" : survey.status} />
            <button
              type="button"
              disabled={regenerating || survey.status !== "complete"}
              onClick={() => void regenerateSummary()}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {regenerating ? copy.regenerateSummaryWorking : copy.regenerateSummaryButton}
            </button>
            {isTestSubmission({
              firstName: survey.firstName,
              lastName: survey.lastName,
              externalId: survey.externalId,
            }) ? (
              <button
                type="button"
                disabled={regenerating || survey.status !== "complete"}
                onClick={() => void regenerateSummary(true)}
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                {copy.regenerateFallbackButton}
              </button>
            ) : null}
            <a
              href={`/api/culture/surveys/${id}/report.pdf?t=${encodeURIComponent(survey.completedAt ?? survey.updatedAt ?? id)}`}
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Survey report (PDF)
            </a>
          </div>
        </div>
      </CultureCard>

      <CultureSurveyReportSummary survey={survey} />

      <div className="flex flex-col gap-6">
        {survey.traitScores ? (
          <CultureCard className="p-4 sm:p-6">
            <CiTraitProfileChart
              title="Survey Traits"
              scores={survey.traitScores}
              arrow={survey.traitArrow}
            />
          </CultureCard>
        ) : (
          <CultureCard className="flex items-center justify-center p-6 text-sm text-muted-foreground">
            Trait chart appears when the survey is completed in XXII (imported CI rows include pattern name only).
          </CultureCard>
        )}
        {survey.jobScores ? (
          <CultureCard className="p-4 sm:p-6">
            <CiTraitProfileChart
              title="Job Behaviors"
              scores={survey.jobScores}
              arrow={survey.jobArrow}
            />
          </CultureCard>
        ) : (
          <CultureCard className="flex items-center justify-center p-6 text-sm text-muted-foreground">
            Job behavior chart appears when the survey is completed in XXII.
          </CultureCard>
        )}
      </div>

      <CultureSurveyNarrativeSections survey={survey} />

      <CultureSection title="Applied positions">
        {survey.linkedPositions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No positions linked.</p>
        ) : (
          <ul className="-mx-5 -mb-5 divide-y divide-border sm:-mx-6 sm:-mb-6">
            {survey.linkedPositions.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6"
              >
                <IdealTraitSparkline ideal={p.idealProfile} variant="inline" />
                <div className="min-w-0 flex-1">
                  <CultureBrandLink href={`/culture/positions/${p.id}`} className="font-semibold">
                    {p.title}
                  </CultureBrandLink>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {[p.externalId, `Ideal: ${p.idealPatternLabel}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {p.matchPercent != null ? (
                  <span className="text-lg font-semibold tabular-nums text-[var(--xxii-blue)]">
                    {p.matchPercent}%
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </CultureSection>

      <CultureSection title="Survey information">
        <CultureDetailGrid>
          <CultureDetailRow label="Survey date" value={formatCultureDate(survey.completedAt)} />
          {survey.companyName ? (
            <CultureDetailRow label={text.culture.surveysCompanyLabel} value={survey.companyName} />
          ) : null}
          <CultureDetailRow label="Name" value={name || "—"} />
          <CultureDetailRow label="Email" value={survey.email} />
          <CultureDetailRow label="Phone" value={survey.phone} />
          <CultureDetailRow
            label="Birth (month/day)"
            value={formatBirthLabel(survey.birthMonth, survey.birthDay)}
          />
          <CultureDetailRow label="Title" value={survey.jobTitle} />
          <CultureDetailRow label="Trait pattern" value={survey.patternLabel} />
          <CultureDetailRow label="Job pattern" value={survey.jobPatternLabel} />
          <CultureDetailRow label="Employee status" value={survey.employeeStatus} />
          <CultureDetailRow label="Completion status" value={survey.status} />
          <CultureDetailRow label="Survey ID" value={survey.externalId ?? survey.id} />
          <CultureDetailRow label="Language" value={survey.language === "en" ? "English" : survey.language} />
          <CultureDetailRow label="Created" value={formatCultureDate(survey.createdAt)} />
          <CultureDetailRow label="Modified" value={formatCultureDate(survey.updatedAt)} />
          <CultureDetailRow label="Notes" value={survey.notes} />
          <CultureDetailRow label="Assigned to (CI)" value={survey.assignedToCi} />
          <CultureDetailRow label="Resume">
            {survey.hasResume ? (
              <span className="flex flex-col gap-1 sm:items-end">
                <a
                  href={`/api/culture/surveys/${id}/resume`}
                  className="text-sm font-medium text-[var(--xxii-blue)] hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {text.culture.previewResume}
                </a>
                <a
                  href={`/api/culture/surveys/${id}/resume`}
                  download
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  {text.culture.downloadResume}
                </a>
              </span>
            ) : survey.documentsReceived ? (
              <span className="text-sm text-muted-foreground sm:text-right">
                {text.culture.ciDocumentsReceived}
              </span>
            ) : (
              <span className="text-sm text-muted-foreground sm:text-right">
                {text.culture.noResumeOnFile}
              </span>
            )}
          </CultureDetailRow>
          {survey.ciReportUrl ? (
            <CultureDetailRow label="CI report">
              <CultureBrandLink
                href={survey.ciReportUrl}
                className="text-sm sm:text-right"
              >
                {text.culture.ciSurveyReport}
              </CultureBrandLink>
            </CultureDetailRow>
          ) : null}
        </CultureDetailGrid>
      </CultureSection>
    </div>
  );
}