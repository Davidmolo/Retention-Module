"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cultureApi } from "@/lib/culture/client";
import { formatCultureLoadError } from "@/lib/culture/loadError";
import type { CultureOverview } from "@/lib/culture/types";
import { text } from "@/src/constants/text";
import { hasDistinctIdealShape } from "@/lib/culture/idealDisplay";
import { IdealTraitSparkline } from "./TraitChart";
import { ChartFrame, useChartsReady } from "./ChartFrame";
import { CultureOrgChartCarousel } from "./CultureOrgChartCarousel";
import { CulturePatternPieChart } from "./CulturePatternPieChart";
import {
  cultureFieldClass,
  culturePageStackClass,
  CultureBrandLink,
  CultureCard,
  CultureEmpty,
  CultureKpi,
  CultureLoadingGrid,
  CultureSection,
  CultureStatusBadge,
} from "./ui";

const CHART_BLUE = "#2f6fed";
const BAR_MAX_ROLES = 5;

export function CultureOverviewPanel() {
  const [data, setData] = useState<CultureOverview | null>(null);
  const [loadError, setLoadError] = useState<ReturnType<typeof formatCultureLoadError> | null>(
    null,
  );
  const [loadKey, setLoadKey] = useState(0);
  const chartsReady = useChartsReady();

  useEffect(() => {
    setLoadError(null);
    cultureApi<CultureOverview>("/api/culture/overview")
      .then(setData)
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : "Could not load overview";
        setLoadError(formatCultureLoadError(msg));
        setData(null);
      });
  }, [loadKey]);

  if (loadError) {
    return (
      <CultureCard className="space-y-3 p-6 text-sm">
        <p className="font-semibold text-destructive">{loadError.title}</p>
        <p className="leading-relaxed text-muted-foreground">{loadError.detail}</p>
        {loadError.retryable ? (
          <Button type="button" variant="outline" size="sm" onClick={() => setLoadKey((k) => k + 1)}>
            {text.culture.retryLoad}
          </Button>
        ) : null}
      </CultureCard>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <CultureLoadingGrid />
        <div className="xxii-card xxii-skeleton h-48 rounded-lg" />
      </div>
    );
  }

  const barData = [...data.applicantsByPosition]
    .sort((a, b) => b.applicants - a.applicants)
    .slice(0, BAR_MAX_ROLES)
    .map((p) => ({
      name: p.title.length > 18 ? `${p.title.slice(0, 16)}…` : p.title,
      fullTitle: p.title,
      applicants: p.applicants,
    }));

  return (
    <div className={culturePageStackClass}>
      <div className="grid gap-4 sm:grid-cols-3 sm:gap-5">
        <CultureKpi
          label="Completed surveys"
          value={data.kpis.completedSurveys}
          hint={
            <Link href="/culture/surveys" className="text-[var(--xxii-blue)] hover:underline">
              View all surveys
            </Link>
          }
        />
        <CultureKpi
          label="Open positions"
          value={data.kpis.openPositions}
          hint={
            <Link href="/culture/positions" className="text-[var(--xxii-blue)] hover:underline">
              Manage positions
            </Link>
          }
        />
        <CultureKpi
          label="Pending invitations"
          value={data.kpis.pendingInvitations}
          hint={
            <Link href="/culture/invitations" className="text-[var(--xxii-blue)] hover:underline">
              Invitations
            </Link>
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CultureSection
          title="My surveys"
          description="Top 4 trait patterns plus Other (same as Culture Index home)."
          action={
            <Link href="/culture/surveys" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              All surveys
            </Link>
          }
        >
          <CulturePatternPieChart patterns={data.patternDistribution} />
        </CultureSection>

        <CultureSection title="Applicants per open role" description="Up to five open roles.">
          {!chartsReady ? (
            <div className="xxii-skeleton h-52 rounded-lg" />
          ) : barData.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open positions yet.</p>
          ) : (
            <ChartFrame>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8eef8" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} interval={0} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} width={28} />
                  <Tooltip
                    cursor={{ fill: "rgba(47,111,237,0.06)" }}
                    contentStyle={{ borderRadius: 12, borderColor: "#e4ebf5" }}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullTitle ?? ""
                    }
                  />
                  <Bar
                    dataKey="applicants"
                    fill={CHART_BLUE}
                    radius={[8, 8, 0, 0]}
                    name="Applicants"
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
          )}
        </CultureSection>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <CultureSection
          title="Org charts"
          description={text.culture.orgChartOverviewNote}
          action={
            <Link href="/culture/org-charts" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              View all
            </Link>
          }
        >
          {data.orgCharts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{text.culture.emptyOrgCharts}</p>
          ) : (
            <CultureOrgChartCarousel charts={data.orgCharts} />
          )}
        </CultureSection>

        <CultureSection
          title="Portal users"
          action={
            <Link href="/culture/users" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              View all
            </Link>
          }
        >
          {data.portalUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">{text.culture.emptyPortalUsers}</p>
          ) : (
            <ul className="space-y-2">
              {data.portalUsers.map((u) => (
                <li key={u.id}>
                  <Link
                    href={`/culture/users/${u.id}`}
                    className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 transition hover:border-[var(--xxii-blue)]/40 hover:bg-muted/20"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--xxii-blue-soft)] text-xs font-semibold text-[var(--xxii-blue)]">
                      {u.name
                        .split(/\s+/)
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-semibold">{u.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                    </span>
                    <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CultureSection>
      </div>

      <CultureSection title="Quick links">
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <Link href="/culture/invitations#new" className={cn(buttonVariants({ size: "lg" }))}>
              Create invitation
            </Link>
            <Link
              href="/culture/positions"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }))}
            >
              Add position
            </Link>
          </div>
          <div className="space-y-5 border-t border-border pt-6">
            {data.companySurveyLinks?.length ? (
              data.companySurveyLinks.map((link) => (
                <div key={link.slug} className="space-y-3 rounded-lg border border-border p-4">
                  <p className="text-sm font-semibold text-foreground">{link.name}</p>
                  <PublicLinkCopy
                    label={`Applicant apply — ${link.name}`}
                    url={link.applicantApplyUrl}
                  />
                  <PublicLinkCopy
                    label={`General survey — ${link.name}`}
                    url={link.generalSurveyUrl}
                  />
                </div>
              ))
            ) : (
              <>
                <PublicLinkCopy label="Applicant apply URL" url={data.publicLinks.applicantApply} />
                <PublicLinkCopy
                  label="General Work Style Assessment URL"
                  url={data.publicLinks.generalSurvey}
                />
              </>
            )}
          </div>
        </div>
      </CultureSection>

      <CultureSection
        title="Open positions"
        description="Ideal trait line = target for the role. Click a title to manage."
        action={
          <Link href="/culture/positions" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            View all
          </Link>
        }
      >
        {data.openPositions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No open positions.</p>
        ) : (
          <ul className="-mx-5 -mb-5 divide-y divide-border sm:-mx-6 sm:-mb-6">
            {data.openPositions.map((p) => (
              <li
                key={p.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6"
              >
                {hasDistinctIdealShape(p.idealProfile) ? (
                  <IdealTraitSparkline ideal={p.idealProfile} variant="inline" />
                ) : (
                  <div className="flex w-[132px] shrink-0 items-center sm:w-[140px]">
                    <span className="w-full rounded-md border border-dashed border-border bg-muted/30 px-2 py-4 text-center text-[10px] font-medium leading-snug text-muted-foreground">
                      Set ideal on position
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1 text-sm">
                  <CultureBrandLink
                    href={`/culture/positions/${p.id}`}
                    className="text-base font-semibold leading-snug"
                  >
                    {p.title}
                  </CultureBrandLink>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {p.idealPatternLabel} · {p.applicantCount} applicant
                    {p.applicantCount === 1 ? "" : "s"}
                  </p>
                </div>
                <CultureStatusBadge status={p.status} className="self-start sm:self-center" />
              </li>
            ))}
          </ul>
        )}
      </CultureSection>

      <CultureSection
        title="Recent surveys"
        action={
          <Link href="/culture/surveys" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
            View all
          </Link>
        }
      >
        {data.recentSurveys.length === 0 ? (
          <CultureEmpty message={text.culture.emptySurveys} />
        ) : (
          <ul className="-mx-5 -mb-5 divide-y divide-border sm:-mx-6 sm:-mb-6">
            {data.recentSurveys.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/culture/surveys/${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-muted/30 sm:px-6"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground">{s.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{s.email}</span>
                  </span>
                  {s.patternLabel ? (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {s.patternLabel}
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CultureSection>
    </div>
  );
}

function PublicLinkCopy({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <label className="block text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-2 flex gap-2">
        <input readOnly className={cultureFieldClass + " flex-1 font-mono text-xs"} value={url} />
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label="Copy link"
          onClick={() => {
            void navigator.clipboard.writeText(url).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            });
          }}
        >
          <Copy className="h-4 w-4" />
        </Button>
      </div>
      {copied ? (
        <p className="mt-2 text-xs font-medium text-[var(--xxii-good)]">Copied</p>
      ) : null}
    </div>
  );
}