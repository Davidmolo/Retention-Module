"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { redesignSurveyId, surveyDisplayId } from "@/lib/culture/surveyReportMeta";
import { text } from "@/src/constants/text";
import { CultureSection } from "./ui";
import { cn } from "@/lib/utils";

function display(v: string | null | undefined) {
  const t = v?.trim();
  return t ? t : text.culture.surveyReport.metaGrid.notProvided;
}

type MetaItem = { label: string; value: string };

function MetaCell({ label, value }: MetaItem) {
  const empty = value === text.culture.surveyReport.metaGrid.notProvided;
  return (
    <div className="min-w-0 py-1">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1 break-words text-sm leading-snug",
          empty ? "text-muted-foreground" : "text-foreground",
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function CultureSurveyReportSummary({ survey }: { survey: CultureSurveySession }) {
  const name = [survey.firstName, survey.lastName].filter(Boolean).join(" ");
  const surveyId = redesignSurveyId(surveyDisplayId(survey), survey.completedAt);
  const pattern = survey.patternLabel ?? "—";
  const m = text.culture.surveyReport.metaGrid;

  const rows: MetaItem[][] = [
    [
      { label: m.surveyId, value: surveyId },
      { label: m.company, value: survey.companyName ?? "XXII Century, Inc." },
      { label: m.date, value: formatCultureDate(survey.completedAt) || m.notProvided },
    ],
    [
      { label: m.email, value: display(survey.email) },
      { label: m.phone, value: display(survey.phone) },
      { label: m.jobTitle, value: display(survey.jobTitle) },
    ],
    [
      { label: m.location, value: survey.locationLabel?.trim() || m.notProvided },
      { label: m.surveyType, value: survey.surveyType ?? "General" },
      { label: m.administeredBy, value: display(survey.administeredBy) },
    ],
  ];

  return (
    <CultureSection title={text.culture.surveyReport.reportHeaderSection}>
      <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">{name || "—"}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text.culture.surveyReport.traitsAndJobLine}</p>

      <div className="mt-4 flex flex-col gap-3 sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="inline-flex w-fit max-w-full rounded-full border border-[#dfe6ec] bg-[#eef2f5] px-4 py-2">
          <span className="text-sm font-semibold text-foreground">{pattern}</span>
        </div>
        <p className="text-sm text-muted-foreground sm:text-right">
          <span className="font-medium text-foreground">{m.surveyId}: </span>
          <span className="break-all font-mono text-xs sm:text-sm">{surveyId}</span>
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-[#f7f9fb] px-3 py-3 sm:px-4 sm:py-3.5">
        <div className="flex flex-col gap-2 sm:gap-2.5">
          {rows.map((row, ri) => (
            <div
              key={ri}
              className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 lg:grid-cols-3 lg:gap-x-4 lg:gap-y-2"
            >
              {row.map((cell) => (
                <MetaCell key={cell.label} label={cell.label} value={cell.value} />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-1 text-xs leading-relaxed text-muted-foreground sm:mt-5 sm:text-sm">
        <p>
          {m.resume}: {survey.hasResume ? m.yes : m.no} · {m.referrer}: {survey.referrer?.trim() || m.notProvided}
        </p>
        {survey.jobPatternLabel && survey.jobPatternLabel !== survey.patternLabel ? (
          <p>
            {m.jobPattern}: {survey.jobPatternLabel}
          </p>
        ) : null}
      </div>
    </CultureSection>
  );
}