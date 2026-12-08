"use client";

import { useEffect, useState } from "react";
import { cultureApi } from "@/lib/culture/client";
import type { CultureOrgChartDetail, CulturePosition } from "@/lib/culture/types";
import { formatCultureDate } from "@/lib/culture/formatDate";
import { text } from "@/src/constants/text";
import { Button } from "@/components/ui/button";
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
  const [allPositions, setAllPositions] = useState<CulturePosition[]>([]);
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    cultureApi<CultureOrgChartDetail>(`/api/culture/org-charts/${id}`).then((c) => {
      setChart(c);
      setLinkedIds(c?.linkedPositions.map((p) => p.id) ?? []);
    });
    cultureApi<{ items: CulturePosition[] }>("/api/culture/positions").then((res) =>
      setAllPositions(res.items ?? []),
    );
  }, [id]);

  function togglePosition(pid: string) {
    setLinkedIds((prev) =>
      prev.includes(pid) ? prev.filter((x) => x !== pid) : [...prev, pid],
    );
  }

  async function saveLinks() {
    setSaving(true);
    setSaveMsg(null);
    try {
      const updated = await cultureApi<CultureOrgChartDetail>(
        `/api/culture/org-charts/${id}/positions`,
        { method: "PATCH", body: JSON.stringify({ positionIds: linkedIds }) },
      );
      setChart(updated);
      setLinkedIds(updated.linkedPositions.map((p) => p.id));
      setSaveMsg(text.culture.orgChartSaveLinksOk);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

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

      <CultureSection title={text.culture.orgChartLinkedPositions}>
        <p className="mb-3 text-xs text-muted-foreground">
          {text.culture.orgChartLinkedPositionsHint}
        </p>
        {allPositions.length === 0 ? (
          <p className="text-sm text-muted-foreground">{text.culture.emptyPositions}</p>
        ) : (
          <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3 text-sm">
            {allPositions.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  className="rounded border-input"
                  checked={linkedIds.includes(p.id)}
                  onChange={() => togglePosition(p.id)}
                />
                {p.title}
              </label>
            ))}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button type="button" disabled={saving} onClick={() => void saveLinks()}>
            {saving ? "Saving…" : text.culture.orgChartSaveLinks}
          </Button>
          {saveMsg ? <span className="text-xs text-muted-foreground">{saveMsg}</span> : null}
        </div>
      </CultureSection>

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