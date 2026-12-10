"use client";

import { TraitChart } from "./TraitChart";
import type { TraitScores } from "@/lib/culture/types";
import { text } from "@/src/constants/text";

const copy = text.culture.publicSurveyResult;

export function CultureSurveyPublicResult({
  patternLabel,
  jobPatternLabel,
  traitScores,
  jobScores,
}: {
  patternLabel: string;
  jobPatternLabel?: string | null;
  traitScores: TraitScores;
  jobScores: TraitScores;
}) {
  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-lg bg-[var(--xxii-blue-soft)] px-4 py-5 text-center text-sm">
        <p className="font-medium text-foreground">{copy.thankYou}</p>
        <p className="mt-3 text-muted-foreground">{copy.profileLead}</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight text-[var(--xxii-blue)]">
          {patternLabel}
        </p>
        {jobPatternLabel && jobPatternLabel !== patternLabel ? (
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.jobPatternLead}{" "}
            <span className="font-semibold text-foreground">{jobPatternLabel}</span>
          </p>
        ) : null}
      </div>
      <TraitChart scores={traitScores} title={copy.traitsChartTitle} compact />
      <TraitChart scores={jobScores} title={copy.jobChartTitle} compact />
      <p className="text-center text-xs text-muted-foreground">
        {copy.traitsEu(traitScores.EU)} · {copy.jobEu(jobScores.EU)}
      </p>
      <p className="text-center text-sm text-muted-foreground">{copy.closeHint}</p>
    </div>
  );
}