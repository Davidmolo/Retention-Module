"use client";

import type { CultureSurveySession } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureSection } from "./ui";

const CHECK_LABELS = [
  "length",
  "digits",
  "banned terms",
  "name check",
  "negated theme",
  "direction",
  "repeated openings",
] as const;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function failedCheckNotes(
  passed: string[] | undefined,
  traits: string[],
  job: string[],
): string[] {
  if (!passed?.length) return [];
  return CHECK_LABELS.filter((c) => !passed.includes(c)).map((check) => {
    if (check !== "length") return `${check}: not passed`;
    const paras = [...traits, ...job];
    const long = paras.findIndex((p) => wordCount(p) > 80);
    if (long >= 0) return `length: not passed, paragraph ${long + 1} has ${wordCount(paras[long])} words`;
    const short = paras.findIndex((p) => wordCount(p) < 12);
    if (short >= 0) return `length: not passed, paragraph ${short + 1} has ${wordCount(paras[short])} words`;
    return "length: not passed";
  });
}

function parseNarrativeChecks(raw: string | null | undefined): {
  checksPassed?: string[];
  retries?: { id: string; check: string; passed: boolean }[];
} | null {
  if (!raw) return null;
  try {
    const list = JSON.parse(raw) as {
      checksPassed?: string[];
      retries?: { id: string; check: string; passed: boolean }[];
    }[];
    return [...list].reverse().find((e) => e.checksPassed?.length || e.retries?.length) ?? null;
  } catch {
    return null;
  }
}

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
          {copy.narrativePendingMessage}
        </p>
        {survey.narrativeStatus ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.narrativeStatusLabel}: {survey.narrativeStatus}
            {survey.narrativeError ? ` · ${copy.narrativeErrorLabel}: ${survey.narrativeError}` : null}
          </p>
        ) : null}
        {survey.validatorTests ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.narrativeValidatorTests(
              survey.validatorTests.passed,
              survey.validatorTests.failed,
              survey.validatorTests.at,
            )}
          </p>
        ) : null}
      </CultureSection>
    );
  }

  const sourceLabel =
    survey.narrativeFallbackReason === "Forced fallback (test)"
      ? copy.narrativeSourceForcedFallback
      : survey.narrativeSource === "grok"
        ? copy.narrativeSourceGrok
        : survey.narrativeSource === "partial"
          ? copy.narrativeSourcePartial
          : survey.narrativeSource === "fallback"
            ? copy.narrativeSourceFallback
            : null;
  const checks = parseNarrativeChecks(survey.narrativeAttemptsJson);

  return (
    <>
      <CultureSection title={copy.narrativeSourceSectionTitle}>
        {sourceLabel ? <p className="text-sm font-medium text-foreground">{sourceLabel}</p> : null}
        {survey.narrativeStatus ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.narrativeStatusLabel}: {survey.narrativeStatus}
            {survey.narrativeAttempts != null ? ` · ${copy.narrativeAttemptsLabel}: ${survey.narrativeAttempts}` : null}
            {survey.narrativeModel ? ` · ${survey.narrativeModel}` : null}
            {survey.narrativeDurationMs != null ? ` · ${survey.narrativeDurationMs}ms` : null}
          </p>
        ) : null}
        {(survey.narrativeSource === "fallback" || survey.narrativeSource === "partial") &&
        survey.narrativeFallbackReason ? (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {survey.narrativeSource === "partial"
              ? copy.narrativePartialDetail
              : copy.narrativeFallbackReasonLabel}
            : {survey.narrativeFallbackReason}
          </p>
        ) : null}
        {survey.narrativeError && survey.narrativeSource !== "fallback" ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.narrativeErrorLabel}: {survey.narrativeError}
          </p>
        ) : null}
        {checks?.checksPassed?.length ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.narrativeChecksPassed}: {checks.checksPassed.join(", ")}
          </p>
        ) : null}
        {failedCheckNotes(checks?.checksPassed, traits, job).map((note) => (
          <p key={note} className="mt-1 text-xs text-muted-foreground">
            {note}
          </p>
        ))}
        {checks?.retries?.length ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.narrativeRetries}:{" "}
            {checks.retries
              .map(
                (r) =>
                  `${r.id} ${r.check}, ${r.passed ? copy.narrativeRetryPassed : copy.narrativeRetryFailed}`,
              )
              .join("; ")}
          </p>
        ) : null}
        {survey.validatorTests ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {copy.narrativeValidatorTests(
              survey.validatorTests.passed,
              survey.validatorTests.failed,
              survey.validatorTests.at,
            )}
          </p>
        ) : null}
        {survey.narrativeAttemptsJson ? (
          <details className="mt-3 text-xs text-muted-foreground">
            <summary>{copy.narrativeAttemptsLog}</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded border border-border bg-muted/40 p-2">
              {survey.narrativeAttemptsJson}
            </pre>
          </details>
        ) : null}
        {survey.narrativePlanJson ? (
          <details className="mt-3 text-xs text-muted-foreground">
            <summary>{copy.narrativePlanSaved}</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded border border-border bg-muted/40 p-2">
              {survey.narrativePlanJson.slice(0, 8000)}
            </pre>
          </details>
        ) : null}
        {survey.narrativeRejectedJson ? (
          <details className="mt-3 text-xs text-muted-foreground">
            <summary>{copy.narrativeRejectedSaved}</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded border border-border bg-muted/40 p-2">
              {survey.narrativeRejectedJson.slice(0, 4000)}
            </pre>
          </details>
        ) : null}
      </CultureSection>
      <CultureSection title={copy.traitsSummaryTitle}>
        <NarrativeBlock paragraphs={traits} />
      </CultureSection>
      <CultureSection title={copy.jobSummaryTitle}>
        <NarrativeBlock paragraphs={job} />
      </CultureSection>
    </>
  );
}