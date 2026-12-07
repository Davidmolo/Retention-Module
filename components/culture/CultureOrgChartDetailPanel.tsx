"use client";

import { useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import type { CultureOrgChartDetail } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { text } from "@/src/constants/text";
import { CultureOrgChartIcon } from "./CultureOrgChartIcon";
import { CulturePatternPieChart } from "./CulturePatternPieChart";
import { CulturePatternMixLines } from "./CulturePatternMixLines";
import { CultureDetailGrid, CultureDetailRow } from "./CultureDetailRows";
import {
  culturePageStackClass,
  CultureBackLink,
  CultureCard,
  CultureSection,
  CultureStatusBadge,
} from "./ui";

export function CultureOrgChartDetailPanel({ id }: { id: string }) {
  const [chart, setChart] = useState<CultureOrgChartDetail | null>(null);

  useEffect(() => {
    cultureApi<CultureOrgChartDetail>(`/api/culture/org-charts/${id}`).then(setChart);
  }, [id]);

  if (!chart) {
    return <div className="xxii-card xxii-skeleton h-48 rounded-lg" />;
  }

  const fmt = (iso: string | null) => formatCultureDate(iso) || "—";
  const mixNote =
    chart.patternMixSource === "members"
      ? `${text.culture.orgChartMixFromMembers} · ${chart.memberCount} surveys`
      : chart.patternMixSource === "company"
        ? text.culture.orgChartMixFromCompany
        : text.culture.orgChartCardNoMix;

  return (
    <div className={culturePageStackClass}>
      <CultureBackLink href="/culture/org-charts">{text.culture.backOrgCharts}</CultureBackLink>
      <CultureCard className="flex flex-col items-center p-8 sm:p-10">
        <CultureOrgChartIcon className="h-20 w-28" />
        <h2 className="mt-4 text-xl font-semibold tracking-tight">{chart.name}</h2>
        {chart.externalId ? (
          <p className="mt-1 text-xs text-muted-foreground">{chart.externalId}</p>
        ) : null}
        <div className="mt-3">
          <CultureStatusBadge status={chart.status} />
        </div>
      </CultureCard>

      <CultureSection title="Survey pattern mix">
        {chart.patternDistribution.length > 0 ? (
          <>
            <p className="mb-3 text-xs text-muted-foreground">{mixNote}</p>
            <CulturePatternPieChart patterns={chart.patternDistribution} />
            <CulturePatternMixLines patterns={chart.patternDistribution} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{text.culture.orgChartCardNoMix}</p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">{text.culture.orgChartMixNote}</p>
      </CultureSection>

      <CultureSection title={text.culture.orgChartDetails}>
        <CultureDetailGrid>
          <CultureDetailRow label="Chart ID" value={chart.id} mono />
          <CultureDetailRow label="External ID" value={chart.externalId} />
          <CultureDetailRow label="Linked surveys" value={String(chart.memberCount)} />
          <CultureDetailRow label="Name" value={chart.name} />
          <CultureDetailRow label="Status" value={chart.status} />
          <CultureDetailRow label="Assigned to" value={chart.assignedTo} />
          <CultureDetailRow label="Created by" value={chart.createdBy} />
          <CultureDetailRow label="Created" value={fmt(chart.sourceCreatedAt)} />
          <CultureDetailRow label="Last updated" value={fmt(chart.sourceModifiedAt)} />
        </CultureDetailGrid>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          {text.culture.orgChartVisualNote}
        </p>
      </CultureSection>
    </div>
  );
}