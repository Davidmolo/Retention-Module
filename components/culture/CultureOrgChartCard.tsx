import Link from "next/link";
import { formatCultureDate } from "@/lib/culture/formatDate";
import type { CultureOrgChart } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { CultureOrgChartIcon } from "./CultureOrgChartIcon";
import { CulturePatternMixLines } from "./CulturePatternMixLines";
import { CulturePatternPieChart } from "./CulturePatternPieChart";
import { CultureStatusBadge } from "./ui";

export function CultureOrgChartCard({
  chart,
  patternMix,
  patternMixSource,
  memberCount,
}: {
  chart: CultureOrgChart;
  patternMix?: { label: string; count: number }[] | null;
  patternMixSource?: "members" | "company" | "empty";
  memberCount?: number;
}) {
  const idLine = [chart.externalId, chart.assignedTo].filter(Boolean).join(" | ");
  const modifiedBy = chart.createdBy ?? chart.assignedTo;
  const modified = chart.sourceModifiedAt
    ? `Modified: ${formatCultureDate(chart.sourceModifiedAt)}`
    : null;

  return (
    <Link
      href={`/culture/org-charts/${chart.id}`}
      className="flex h-full flex-col rounded-lg border border-border bg-card p-4 transition hover:border-[var(--xxii-blue)]/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{chart.name}</h3>
        <CultureStatusBadge status={chart.status} />
      </div>
      {idLine ? (
        <p className="mt-1 text-xs text-muted-foreground">{idLine}</p>
      ) : null}
      {patternMix && patternMix.length > 0 ? (
        <>
          <p className="mt-2 text-[10px] text-muted-foreground">
            {patternMixSource === "members"
              ? `${text.culture.orgChartMixFromMembers}${memberCount != null ? ` · ${memberCount} surveys` : ""}`
              : text.culture.orgChartMixFromCompany}
          </p>
          <div className="my-3">
            <CulturePatternPieChart patterns={patternMix} heightClass="h-36" compact />
          </div>
          <CulturePatternMixLines patterns={patternMix} />
        </>
      ) : (
        <div className="my-4 flex flex-col items-center gap-2 px-2">
          <CultureOrgChartIcon className="h-14 w-20 opacity-90" />
          <p className="text-center text-[11px] leading-snug text-muted-foreground">
            {text.culture.orgChartCardNoMix}
          </p>
        </div>
      )}
      {modified ? (
        <p className="mt-3 text-[11px] text-muted-foreground">
          {modified}
          {modifiedBy ? ` · ${modifiedBy}` : ""}
        </p>
      ) : null}
    </Link>
  );
}