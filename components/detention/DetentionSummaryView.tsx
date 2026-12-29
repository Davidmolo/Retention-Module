"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Download,
  ExternalLink,
  Filter,
  Search,
} from "lucide-react";
import clsx from "clsx";
import {
  DETENTION_STATUSES,
  type DetentionDispatcherSummary,
  type DetentionDispatcherTrend,
  type DetentionPartyRow,
  type DetentionComplianceGroup,
  type DetentionComplianceItem,
  type DetentionPeriodClaim,
  type DetentionPeriodSummary,
  type DetentionRateBar,
} from "@/lib/detention/types";
import {
  ComplianceMark,
  GeneralComplianceMark,
  DetentionComplianceView,
} from "@/components/detention/DetentionComplianceView";
import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import {
  scoreComplianceItems,
} from "@/lib/detention/complianceRollup";
import {
  complianceItemInWeekKey,
  complianceItemMonthKey,
  detentionEmailPoolCount,
} from "@/lib/detention/periodBuckets";
import { gmailSearchUrl } from "@/lib/detention/gmailLinks";
import {
  downloadOneDispatcherComplianceCsv,
  type ComplianceExportRange,
} from "@/lib/detention/exportCompliance";
import { filterComplianceItemsForSummary } from "@/lib/detention/complianceSummaryFilter";
import type { DetentionSummaryFilters } from "@/lib/detention/summary";
import { parseFilters } from "@/app/api/detention/summary/route";
import { SkeletonSummaryCards } from "@/components/ui/skeleton";
import {
  appendDetentionEmailSearchParams,
  detentionCalendarYearRange,
  detentionFilterYears,
  detentionRangeYear,
  DETENTION_FILTER_MONTHS,
} from "@/lib/detention/dateFilters";

function money(n: number) {
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function FilterControl({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 whitespace-nowrap">
        {label}
      </span>
      {children}
    </label>
  );
}

const filterControlClass =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--xxii-brand,#1e4d9c)]";

const tableScrollY =
  "min-w-0 max-h-[min(50dvh,36rem)] overflow-auto overscroll-x-contain";
const summaryTable =
  "w-full min-w-[64rem] text-left text-xs sm:min-w-[72rem]";
const dispatcherSummaryTable =
  "w-full min-w-[82rem] text-left text-xs sm:min-w-[88rem]";

type SortDir = "asc" | "desc";

function SortTh<K extends string>({
  label,
  col,
  sortKey,
  sortDir,
  onSort,
  title,
  className,
}: {
  label: string;
  col: K;
  sortKey: K;
  sortDir: SortDir;
  onSort: (col: K) => void;
  title?: string;
  className?: string;
}) {
  const active = sortKey === col;
  return (
    <th
      className={clsx("px-3 py-3 font-medium sm:px-4", className)}
      title={title || label}
    >
      <button
        type="button"
        onClick={() => onSort(col)}
        className={clsx(
          "inline-flex max-w-full items-center gap-1 whitespace-nowrap text-left uppercase tracking-wide transition-colors hover:text-slate-800",
          active ? "text-slate-800" : "text-slate-500"
        )}
      >
        <span>{label}</span>
        {active ? (
          sortDir === "asc" ? (
            <ArrowUp size={12} className="shrink-0" />
          ) : (
            <ArrowDown size={12} className="shrink-0" />
          )
        ) : (
          <ArrowUpDown size={12} className="shrink-0 opacity-40" />
        )}
      </button>
    </th>
  );
}

type PeriodSortKey =
  | "label"
  | "submitted"
  | "approved"
  | "submittedAmount"
  | "paid"
  | "collectedAmount"
  | "collectionRate"
  | "open"
  | "openAmount";

function comparePeriod(
  a: DetentionPeriodSummary,
  b: DetentionPeriodSummary,
  key: PeriodSortKey,
  dir: SortDir
): number {
  const mul = dir === "asc" ? 1 : -1;
  if (key === "label") {
    return mul * a.label.localeCompare(b.label, undefined, { numeric: true });
  }
  return mul * ((a[key] as number) - (b[key] as number));
}

function RateBar({
  bar,
  onClick,
  open,
}: {
  bar: DetentionRateBar;
  onClick?: () => void;
  open?: boolean;
}) {
  const width = Math.max(0, Math.min(bar.rate, 100));
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className="flex w-full items-center gap-2 text-left"
    >
      <span className="w-24 shrink-0 text-xs font-medium text-slate-700 sm:w-36">
        {bar.label}
        {bar.hint ? (
          <span className="mt-0.5 block font-normal text-[10px] text-slate-400">
            {bar.hint}
          </span>
        ) : null}
      </span>
      <span className="relative h-6 min-w-0 flex-1 overflow-hidden rounded bg-slate-100">
        <span
          className="block h-6 rounded bg-emerald-500"
          style={{ width: `${width}%` }}
        />
        <span className="absolute inset-0 flex items-center px-2 text-[11px] font-semibold text-slate-900">
          {bar.rate}%
        </span>
      </span>
      {onClick ? (
        <ChevronDown
          size={14}
          className={clsx("shrink-0 text-slate-400", open && "rotate-180")}
        />
      ) : null}
    </Tag>
  );
}

function SummaryTable({
  title,
  rows,
  submittedHint,
  collectedHint,
  weekLimitNote,
  currentBadge,
  kind,
  filterQuery,
  compliance,
}: {
  title: string;
  rows: DetentionPeriodSummary[];
  submittedHint: string;
  collectedHint: string;
  weekLimitNote?: string;
  currentBadge: string;
  kind: "week" | "month";
  filterQuery: string;
  compliance?: DetentionComplianceGroup[];
}) {
  const summaryFilters = useMemo(
    () => parseFilters(new URLSearchParams(filterQuery)),
    [filterQuery]
  );
  const complianceItems = useMemo(
    () =>
      filterComplianceItemsForSummary(
        (compliance || []).flatMap((g) => g.items),
        summaryFilters
      ),
    [compliance, summaryFilters]
  );
  const periodScore = (key: string) => {
    if (!complianceItems.length) {
      return {
        answered: 0,
        notAnswered: 0,
        rate: 0,
        fine: 0,
        manual: 0,
        na: 0,
        emailScored: 0,
      };
    }
    if (kind === "month") {
      return scoreComplianceItems(
        complianceItems,
        (item) => complianceItemMonthKey(item) === key
      );
    }
    return scoreComplianceItems(complianceItems, (item) =>
      complianceItemInWeekKey(item, key)
    );
  };
  const [sortKey, setSortKey] = useState<PeriodSortKey>("label");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  // Default: keep API order (newest period first). First click on a column sorts.
  const [userSorted, setUserSorted] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [claimsByKey, setClaimsByKey] = useState<
    Record<string, DetentionPeriodClaim[]>
  >({});
  const [claimError, setClaimError] = useState<string | null>(null);
  const [loadCustomer, setLoadCustomer] = useState("all");
  const [loadDispatcher, setLoadDispatcher] = useState("all");
  const [loadPaid, setLoadPaid] = useState("all");

  useEffect(() => {
    setOpenKey(null);
    setClaimsByKey({});
    setClaimError(null);
    setLoadCustomer("all");
    setLoadDispatcher("all");
    setLoadPaid("all");
  }, [filterQuery]);

  const togglePeriod = async (key: string) => {
    setClaimError(null);
    if (openKey === key) {
      setOpenKey(null);
      return;
    }
    setOpenKey(key);
    if (claimsByKey[key]) return;
    const res = await fetch(
      `/api/detention/summary/detail?kind=${kind}&key=${encodeURIComponent(key)}&${filterQuery}`,
      { credentials: "include" }
    );
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setClaimError(json.error || "Could not load detentions");
      return;
    }
    setClaimsByKey((current) => ({
      ...current,
      [key]: json.data.claims || [],
    }));
  };

  const onSort = (col: PeriodSortKey) => {
    setUserSorted(true);
    if (sortKey === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col);
      setSortDir(col === "label" ? "desc" : "desc");
    }
  };

  const sorted = useMemo(() => {
    if (!userSorted) return rows;
    return [...rows].sort((a, b) => comparePeriod(a, b, sortKey, sortDir));
  }, [rows, userSorted, sortKey, sortDir]);

  const shownClaims = (claims: DetentionPeriodClaim[]) => {
    if (kind !== "week") return claims;
    return claims.filter((claim) => {
      if (loadCustomer !== "all" && (claim.customer || "") !== loadCustomer) return false;
      if (loadDispatcher !== "all" && (claim.dispatcher || "") !== loadDispatcher) return false;
      if (loadPaid === "paid" && !claim.paid) return false;
      if (loadPaid === "unpaid" && claim.paid) return false;
      return true;
    });
  };

  const loadFilters = (claims: DetentionPeriodClaim[]) => {
    if (kind !== "week") return null;
    const customers = [...new Set(claims.map((c) => c.customer || "").filter(Boolean))].sort();
    const dispatchers = [...new Set(claims.map((c) => c.dispatcher || "").filter(Boolean))].sort();
    return (
      <div className="mb-2 flex flex-wrap gap-2">
        <select value={loadCustomer} onChange={(e) => setLoadCustomer(e.target.value)} className="rounded border border-border bg-background px-2 py-1 text-xs">
          <option value="all">All customers</option>
          {customers.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select value={loadDispatcher} onChange={(e) => setLoadDispatcher(e.target.value)} className="rounded border border-border bg-background px-2 py-1 text-xs">
          <option value="all">All dispatchers</option>
          {dispatchers.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
        <select value={loadPaid} onChange={(e) => setLoadPaid(e.target.value)} className="rounded border border-border bg-background px-2 py-1 text-xs">
          <option value="all">Paid and unpaid</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Not paid</option>
        </select>
      </div>
    );
  };

  return (
    <div className="xxii-card min-w-0 overflow-hidden">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Submitted = {submittedHint} Collected = {collectedHint}
        </p>
        {weekLimitNote ? (
          <p className="mt-1 text-xs text-muted-foreground">{weekLimitNote}</p>
        ) : null}
        <p className="mt-1 text-xs text-muted-foreground">
          Submitted includes denied. Not denied leaves denied out. % collected is
          paid claims divided by approved. Click a {kind} to see its approved
          detentions. The in-progress period is marked{" "}
          <span className="font-semibold text-sky-800">{currentBadge}</span>.
        </p>
      </div>
      {!rows.length ? (
        <div className="p-6 text-sm text-muted-foreground">No data yet.</div>
      ) : (
        <>
        <div className="max-h-[55dvh] space-y-2 overflow-y-auto p-3 xl:hidden">
          {sorted.map((r) => {
            const open = openKey === r.key;
            const claims = claimsByKey[r.key];
            return (
              <div
                key={r.key}
                className={clsx(
                  "rounded-xl border border-border p-3",
                  r.isCurrent && "bg-sky-50"
                )}
              >
                <button
                  type="button"
                  onClick={() => void togglePeriod(r.key)}
                  className="flex w-full items-center gap-2 text-left text-sm font-semibold text-[var(--xxii-brand,#1e4d9c)]"
                >
                  <ChevronDown
                    size={14}
                    className={clsx("shrink-0 text-slate-400", open && "rotate-180")}
                  />
                  <span className="min-w-0 flex-1">{r.label}</span>
                  <span className="shrink-0 tabular-nums">{r.collectionRate}%</span>
                </button>
                {r.hint ? (
                  <p className="mt-1 pl-5 text-[11px] text-slate-400">{r.hint}</p>
                ) : null}
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-3">
                  <div><dt className="text-slate-500">Submitted</dt><dd className="tabular-nums">{r.submitted}</dd></div>
                  <div><dt className="text-slate-500">Not denied</dt><dd className="tabular-nums">{r.approved}</dd></div>
                  <div><dt className="text-slate-500">Manually added</dt><dd className="tabular-nums">{countMoney(r.manual, r.manualAmount)}</dd></div>
                  <div><dt className="text-slate-500">Submitted $</dt><dd className="tabular-nums">{money(r.submittedAmount)}</dd></div>
                  <div><dt className="text-slate-500">Paid</dt><dd className="tabular-nums">{r.paid}</dd></div>
                  <div><dt className="text-slate-500">Collected $</dt><dd className="font-semibold tabular-nums text-emerald-700">{money(r.collectedAmount)}</dd></div>
                  <div><dt className="text-slate-500">Still open</dt><dd className="tabular-nums">{r.open} · {money(r.openAmount)}</dd></div>
                </dl>
                {open ? (
                  <div className="mt-2 space-y-2 border-t border-border pt-2">
                    {claimError ? (
                      <p className="text-sm text-rose-600">{claimError}</p>
                    ) : !claims ? (
                      <p className="text-sm text-slate-500">Loading…</p>
                    ) : claims.length === 0 ? (
                      <p className="text-sm text-slate-500">No approved detentions.</p>
                    ) : (
                      <>
                      {loadFilters(claims)}
                      {shownClaims(claims).length === 0 ? (
                        <p className="text-sm text-slate-500">No loads match these filters.</p>
                      ) : null}
                      {shownClaims(claims).map((claim) => (
                        <div key={claim.id} className="grid grid-cols-2 gap-1 text-xs">
                          <div className="col-span-2 font-medium">
                            {claim.paid && claim.loadLink ? (
                              <a href={claim.loadLink} target="_blank" rel="noreferrer" className="text-[var(--xxii-brand,#1e4d9c)] underline">
                                {claim.loadNumber || "OpenRoad load"}
                              </a>
                            ) : (
                              claim.loadNumber || "—"
                            )}
                          </div>
                          <span>{claim.customer || "—"} · {claim.dispatcher || "—"}</span>
                          <span className="text-right">{claim.paid ? "Paid" : "Not paid"} · {claim.amount == null ? "—" : money(claim.amount)}</span>
                        </div>
                      ))}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className={clsx("hidden min-w-0 xl:block", tableScrollY)}>
          <table
            className={clsx(
              summaryTable,
              compliance?.length && "sm:min-w-[96rem]"
            )}
          >
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <SortTh
                  label="Period"
                  col="label"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <SortTh
                  label="Submitted"
                  col="submitted"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Every claim received, including denied"
                />
                <SortTh
                  label="Not denied"
                  col="approved"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="All claims except Denied. Includes manually added."
                />
                <th
                  className="px-3 py-3 font-medium"
                  title="Submitted minus Not denied"
                >
                  Denied
                </th>
                <th
                  className="px-3 py-3 font-medium"
                  title="Not denied minus Manually added — same pool as Answered + Not answered + N/A"
                >
                  Email detentions
                </th>
                <th className="px-3 py-3 font-medium" title="Hand-added in XXII — not compliance scored">
                  Manually added
                </th>
                <SortTh
                  label="Submitted $"
                  col="submittedAmount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title={submittedHint}
                />
                <SortTh
                  label="Paid"
                  col="paid"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <SortTh
                  label="Collected $"
                  col="collectedAmount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title={collectedHint}
                />
                <SortTh
                  label="% collected"
                  col="collectionRate"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Paid claims divided by approved detentions"
                />
                <SortTh
                  label="Still open"
                  col="open"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <SortTh
                  label="Open $"
                  col="openAmount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                {compliance?.length ? (
                  <>
                    <th className="px-3 py-3 font-medium">Answered</th>
                    <th className="px-3 py-3 font-medium">Not answered</th>
                    <th className="px-3 py-3 font-medium">Compliance %</th>
                    <th className="px-3 py-3 font-medium">Total fines</th>
                    <th className="px-3 py-3 font-medium">N/A</th>
                  </>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.map((r) => {
                const open = openKey === r.key;
                const claims = claimsByKey[r.key];
                return (
                <Fragment key={r.key}>
                <tr
                  className={clsx(
                    "hover:bg-slate-50/80",
                    r.isCurrent && "bg-sky-50/90 ring-1 ring-inset ring-sky-200"
                  )}
                >
                  <td className="px-4 py-3 font-medium text-slate-900">
                    <button
                      type="button"
                      onClick={() => void togglePeriod(r.key)}
                      className="flex flex-wrap items-center gap-2 text-left text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                    >
                      <ChevronDown
                        size={14}
                        className={clsx("text-slate-400", open && "rotate-180")}
                      />
                      <span>{r.label}</span>
                      {r.isCurrent ? (
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800 ring-1 ring-sky-200">
                          {currentBadge}
                        </span>
                      ) : null}
                    </button>
                    {r.hint ? (
                      <div className="pl-5 text-[11px] font-normal text-slate-400">
                        {r.hint}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.submitted}</td>
                  <td className="px-4 py-3 tabular-nums">{r.approved}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-600">
                    {r.submitted - r.approved}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-medium text-slate-800">
                    {detentionEmailPoolCount(r.approved, r.manual, r.email)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {countMoney(r.manual, r.manualAmount)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {money(r.submittedAmount)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.paid}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums text-emerald-700">
                    {money(r.collectedAmount)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.collectionRate}%</td>
                  <td className="px-4 py-3 tabular-nums">{r.open}</td>
                  <td className="px-4 py-3 tabular-nums">{money(r.openAmount)}</td>
                  {compliance?.length || r.complianceAnswered != null ? (() => {
                    const scored =
                      r.complianceAnswered != null ||
                      r.complianceNotAnswered != null
                        ? {
                            answered: r.complianceAnswered ?? 0,
                            notAnswered: r.complianceNotAnswered ?? 0,
                            rate: r.complianceRate ?? 0,
                            fine: r.complianceFine ?? 0,
                            na: r.complianceNa ?? 0,
                          }
                        : periodScore(r.key);
                    return (
                      <>
                        <td className="px-3 py-3 tabular-nums text-emerald-700">{scored.answered}</td>
                        <td className="px-3 py-3 tabular-nums text-rose-700">{scored.notAnswered}</td>
                        <td className="px-3 py-3 tabular-nums">{scored.rate}%</td>
                        <td className="px-3 py-3 tabular-nums text-rose-700">{money(scored.fine)}</td>
                        <td className="px-3 py-3 tabular-nums">{scored.na}</td>
                      </>
                    );
                  })() : null}
                </tr>
                {open ? (
                  <tr className="bg-slate-50/80">
                    <td colSpan={compliance?.length ? 17 : 12} className="px-4 py-3">
                      {claimError ? (
                        <p className="text-sm text-rose-600">{claimError}</p>
                      ) : !claims ? (
                        <p className="text-sm text-slate-500">Loading…</p>
                      ) : claims.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          No approved detentions.
                        </p>
                      ) : (
                        <>
                        {loadFilters(claims)}
                        {shownClaims(claims).length === 0 ? (
                          <p className="mb-2 text-sm text-slate-500">No loads match these filters.</p>
                        ) : null}
                        <table className="w-full text-left text-xs">
                          <thead className="text-slate-500">
                            <tr>
                              <th className="py-1 pr-3 font-medium">Load</th>
                              <th className="py-1 pr-3 font-medium">Customer</th>
                              <th className="py-1 pr-3 font-medium">Dispatcher</th>
                              <th className="py-1 pr-3 font-medium">Amount</th>
                              <th className="py-1 font-medium">Paid</th>
                            </tr>
                          </thead>
                          <tbody>
                            {shownClaims(claims).map((claim) => (
                              <tr key={claim.id} className="border-t border-slate-200">
                                <td className="py-1.5 pr-3">
                                  {claim.paid && claim.loadLink ? (
                                    <a
                                      href={claim.loadLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                                    >
                                      {claim.loadNumber || "OpenRoad load"}
                                    </a>
                                  ) : (
                                    claim.loadNumber || "—"
                                  )}
                                </td>
                                <td className="py-1.5 pr-3">{claim.customer || "—"}</td>
                                <td className="py-1.5 pr-3">{claim.dispatcher || "—"}</td>
                                <td className="py-1.5 pr-3 tabular-nums">
                                  {claim.amount == null ? "—" : money(claim.amount)}
                                </td>
                                <td className="py-1.5">
                                  {claim.paid ? (
                                    <span className="font-semibold text-emerald-700">Paid</span>
                                  ) : (
                                    "Not paid"
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        </>
                      )}
                    </td>
                  </tr>
                ) : null}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

type DispatcherSortKey =
  | "dispatcher"
  | "submitted"
  | "approved"
  | "paid"
  | "collectedAmount"
  | "collectionRate"
  | "open"
  | "openAmount"
  | "compliance";

function compareDispatcher(
  a: DetentionDispatcherSummary,
  b: DetentionDispatcherSummary,
  key: Exclude<DispatcherSortKey, "compliance">,
  dir: SortDir
): number {
  const mul = dir === "asc" ? 1 : -1;
  if (key === "dispatcher") {
    return mul * a.dispatcher.localeCompare(b.dispatcher);
  }
  return mul * ((a[key] as number) - (b[key] as number));
}

function complianceFor(
  groups: DetentionComplianceGroup[],
  name: string,
  filters: DetentionSummaryFilters
) {
  const items = filterComplianceItemsForSummary(
    complianceItemsFor(groups, name),
    filters
  );
  return scoreComplianceItems(items, () => true);
}

function countMoney(count: number, amount: number) {
  return `${count} / ${money(amount)}`;
}

function complianceItemsFor(
  groups: DetentionComplianceGroup[],
  dispatcher: string,
  filters?: DetentionSummaryFilters
): DetentionComplianceItem[] {
  const raw =
    groups.find(
      (g) => g.dispatcher.toLowerCase() === dispatcher.toLowerCase()
    )?.items || [];
  return filters ? filterComplianceItemsForSummary(raw, filters) : raw;
}

function DispatcherComplianceReportButton({
  dispatcher,
  items,
  range,
  summaryFilters,
  className,
}: {
  dispatcher: string;
  items: DetentionComplianceItem[];
  range: ComplianceExportRange;
  summaryFilters: DetentionSummaryFilters;
  className?: string;
}) {
  return (
    <button
      type="button"
      title="Download CSV: fines, email dates, and loads not answered within 48h"
      onClick={(e) => {
        e.stopPropagation();
        downloadOneDispatcherComplianceCsv(
          dispatcher,
          items,
          range,
          summaryFilters
        );
      }}
      className={clsx(
        "inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50",
        className
      )}
    >
      <Download size={12} />
      Report
    </button>
  );
}

function DispatcherEmails({
  dispatcher,
  items,
  exportRange,
  summaryFilters,
}: {
  dispatcher: string;
  items: DetentionComplianceItem[];
  exportRange: ComplianceExportRange;
  summaryFilters: DetentionSummaryFilters;
}) {
  const [which, setWhich] = useState<"all" | "answered" | "missed">("all");
  const shown = items.filter((item) => {
    if (which === "missed") return item.dispatcherCompliance === "missed";
    if (which === "answered") {
      return (
        item.dispatcherCompliance === "ok" ||
        item.dispatcherCompliance === "pending" ||
        item.dispatcherCompliance === "no_follow_up"
      );
    }
    return true;
  });
  return (
    <div className="mt-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-500">Detention emails</span>
        <DispatcherComplianceReportButton
          dispatcher={dispatcher}
          items={items}
          range={exportRange}
          summaryFilters={summaryFilters}
        />
        {(
          [
            ["all", "All"],
            ["answered", "Answered"],
            ["missed", "Not answered"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setWhich(key)}
            className={clsx(
              "rounded-full px-2 py-0.5 text-xs font-semibold",
              which === key
                ? "bg-[var(--xxii-brand,#1e4d9c)] text-white"
                : "bg-white text-slate-600 ring-1 ring-slate-200"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {!shown.length ? (
        <p className="text-sm text-slate-500">No detention emails for this filter.</p>
      ) : (
        <div className="max-h-80 min-w-0 overflow-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[52rem] text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-3 py-2 font-medium">Email date</th>
                <th className="px-3 py-2 font-medium">Customer / Load</th>
                <th className="px-3 py-2 font-medium">Amount</th>
                <th className="px-3 py-2 font-medium">Compliance within 48h</th>
                <th className="px-3 py-2 font-medium">General compliance</th>
                <th className="px-3 py-2 font-medium">Fine</th>
                <th className="px-3 py-2 font-medium">Thread</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((item) => {
                const thread = gmailSearchUrl({
                  loadNumber: item.loadNumber,
                  shipmentNumber: item.shipmentNumber,
                });
                return (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap px-3 py-2">
                      {item.emailDate
                        ? new Date(item.emailDate).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-medium">{item.customer || "—"}</div>
                      <div className="text-slate-500">
                        Load{" "}
                        {item.loadLink && item.loadNumber ? (
                          <a
                            href={item.loadLink}
                            target="_blank"
                            rel="noreferrer"
                            title="Open load in OpenRoad"
                            className="font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                          >
                            {item.loadNumber}
                          </a>
                        ) : (
                          item.loadNumber || "—"
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {item.amount == null ? "—" : money(item.amount)}
                    </td>
                    <td className="px-3 py-2">
                      <ComplianceMark value={item.dispatcherCompliance} />
                    </td>
                    <td className="px-3 py-2">
                      <GeneralComplianceMark
                        within48h={item.dispatcherCompliance}
                        repliedAt={item.dispatcherRepliedAt}
                        emailDate={item.emailDate}
                      />
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums">
                      {item.dispatcherCompliance === "missed"
                        ? money(DISPATCHER_UNANSWERED_FINE)
                        : "—"}
                    </td>
                    <td className="px-3 py-2">
                      {thread ? (
                        <a
                          href={thread}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                        >
                          Thread <ExternalLink size={12} />
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const DISPATCHER_COLLECTION_TREND = {
  title: "Collection rate by month & week",
  help:
    "Shows paid ÷ approved by fleet week. Only months/weeks that still had at least one approved detention not yet paid are listed. This is not the same as the Paid / $ column above (that column is actual dollars collected).",
  empty:
    "No unpaid approved detentions in this filter — every approved claim is already paid, so there is no rate chart to show. See the Paid column above for how much was collected.",
} as const;

function DispatcherCollectionTrend({
  trend,
  trendError,
  openMonth,
  setOpenMonth,
}: {
  trend: DetentionDispatcherTrend | undefined;
  trendError: string | null;
  openMonth: string | null;
  setOpenMonth: (value: string | null | ((current: string | null) => string | null)) => void;
}) {
  return (
    <div className="mt-4 border-t border-border pt-3">
      <p className="text-xs font-semibold text-slate-700">
        {DISPATCHER_COLLECTION_TREND.title}
      </p>
      <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">
        {DISPATCHER_COLLECTION_TREND.help}
      </p>
      <div className="mt-2">
        {trendError ? (
          <p className="text-sm text-rose-600">{trendError}</p>
        ) : !trend ? (
          <p className="text-sm text-slate-500">Loading…</p>
        ) : trend.months.length === 0 ? (
          <p className="text-sm text-slate-500">{DISPATCHER_COLLECTION_TREND.empty}</p>
        ) : (
          <div className="space-y-2">
            {trend.months.map((month) => (
              <div key={month.key} className="space-y-2">
                <RateBar
                  bar={month}
                  open={openMonth === month.key}
                  onClick={() =>
                    setOpenMonth((current) =>
                      current === month.key ? null : month.key
                    )
                  }
                />
                {openMonth === month.key ? (
                  <div className="space-y-1.5 pl-6">
                    {month.weeks.map((week) => (
                      <RateBar key={week.key} bar={week} />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function DispatcherTable({
  rows,
  filterQuery,
  compliance,
  exportRange,
  summaryFilters,
}: {
  rows: DetentionDispatcherSummary[];
  compliance: DetentionComplianceGroup[];
  filterQuery: string;
  exportRange: ComplianceExportRange;
  summaryFilters: DetentionSummaryFilters;
}) {
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<DispatcherSortKey>("collectedAmount");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [openName, setOpenName] = useState<string | null>(null);
  const [openMonth, setOpenMonth] = useState<string | null>(null);
  const [trends, setTrends] = useState<Record<string, DetentionDispatcherTrend>>(
    {}
  );
  const [trendError, setTrendError] = useState<string | null>(null);

  const unansweredFine = (name: string) =>
    complianceFor(compliance, name, summaryFilters).fine;

  useEffect(() => {
    setOpenName(null);
    setOpenMonth(null);
    setTrends({});
    setTrendError(null);
  }, [filterQuery]);

  const toggleDispatcher = async (name: string) => {
    setTrendError(null);
    setOpenMonth(null);
    if (openName === name) {
      setOpenName(null);
      return;
    }
    setOpenName(name);
    if (trends[name]) return;
    const res = await fetch(
      `/api/detention/summary/detail?kind=dispatcher&key=${encodeURIComponent(name)}&${filterQuery}`,
      { credentials: "include" }
    );
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setTrendError(json.error || "Could not load the trend");
      return;
    }
    setTrends((current) => ({ ...current, [name]: json.data }));
  };

  const onSort = (col: DispatcherSortKey) => {
    if (sortKey === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(col);
      setSortDir(col === "dispatcher" ? "asc" : "desc");
    }
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const base = !needle
      ? rows
      : rows.filter((r) => r.dispatcher.toLowerCase().includes(needle));
    return [...base].sort((a, b) => {
      if (sortKey === "compliance") {
        const mul = sortDir === "asc" ? 1 : -1;
        return (
          mul *
          (complianceFor(compliance, a.dispatcher, summaryFilters).rate -
            complianceFor(compliance, b.dispatcher, summaryFilters).rate)
        );
      }
      return compareDispatcher(a, b, sortKey, sortDir);
    });
  }, [rows, q, sortKey, sortDir, compliance, summaryFilters]);

  return (
    <div className="xxii-card min-w-0 overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">
            By dispatcher
          </h2>
          <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
            Same date rules as the month table: Answered + Not answered + N/A =
            Email detentions (Not denied − Manually added). Total fines is $25
            for each not answered
            email in that window. Use Report next to a name to download a CSV for
            accounting (fines and unanswered loads). Click a name for detention
            emails and the collection-rate chart.
          </p>
        </div>
        {rows.length ? (
          <div className="relative w-full shrink-0 sm:w-56">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Find dispatcher…"
                className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-[var(--xxii-brand,#1e4d9c)]"
              />
          </div>
        ) : null}
      </div>
      {!rows.length ? (
        <div className="p-6 text-sm text-muted-foreground">No data yet.</div>
      ) : !filtered.length ? (
        <div className="p-6 text-sm text-muted-foreground">
          No dispatcher matches “{q.trim()}”.
        </div>
      ) : (
        <>
        <div className="max-h-[55dvh] min-w-0 space-y-2 overflow-y-auto p-3 2xl:hidden">
          {filtered.map((r) => {
            const open = openName === r.dispatcher;
            const trend = trends[r.dispatcher];
            return (
              <div key={r.dispatcher} className="rounded-xl border border-border p-3">
                <div className="flex w-full items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleDispatcher(r.dispatcher)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold text-[var(--xxii-brand,#1e4d9c)]"
                  >
                    <ChevronDown size={14} className={clsx("shrink-0", open && "rotate-180")} />
                    <span className="min-w-0 flex-1 truncate">{r.dispatcher}</span>
                    <span className="shrink-0 tabular-nums">{r.collectionRate}%</span>
                  </button>
                  <DispatcherComplianceReportButton
                    dispatcher={r.dispatcher}
                    items={complianceItemsFor(compliance, r.dispatcher, summaryFilters)}
                    range={exportRange}
                    summaryFilters={summaryFilters}
                  />
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-3">
                  <div><dt className="text-slate-500">Submitted</dt><dd>{r.submitted}</dd></div>
                  <div><dt className="text-slate-500">Approved</dt><dd>{countMoney(r.approved, r.approvedAmount)}</dd></div>
                  <div><dt className="text-slate-500">Manually added</dt><dd>{countMoney(r.manual, r.manualAmount)}</dd></div>
                  <div><dt className="text-slate-500">Paid</dt><dd>{countMoney(r.paid, r.collectedAmount)}</dd></div>
                  <div><dt className="text-slate-500">Open</dt><dd>{r.open} · {money(r.openAmount)}</dd></div>
                  <div><dt className="text-slate-500">Answered</dt><dd>{complianceFor(compliance, r.dispatcher, summaryFilters).answered}</dd></div>
                  <div><dt className="text-slate-500">Not answered</dt><dd>{complianceFor(compliance, r.dispatcher, summaryFilters).notAnswered}</dd></div>
                  <div><dt className="text-slate-500">Compliance</dt><dd>{complianceFor(compliance, r.dispatcher, summaryFilters).rate}%</dd></div>
                  <div><dt className="text-slate-500">Total fines</dt><dd className="font-semibold text-rose-700">{money(unansweredFine(r.dispatcher))}</dd></div>
                  <div><dt className="text-slate-500">N/A</dt><dd>{complianceFor(compliance, r.dispatcher, summaryFilters).na}</dd></div>
                </dl>
                {open ? (
                  <div className="mt-2 space-y-2 border-t border-border pt-2">
                    <DispatcherEmails
                      dispatcher={r.dispatcher}
                      items={complianceItemsFor(compliance, r.dispatcher, summaryFilters)}
                      exportRange={exportRange}
                      summaryFilters={summaryFilters}
                    />
                    <DispatcherCollectionTrend
                      trend={trend}
                      trendError={trendError}
                      openMonth={openMonth}
                      setOpenMonth={setOpenMonth}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <div className={clsx("hidden min-w-0 2xl:block", tableScrollY)}>
          <table className={dispatcherSummaryTable}>
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <SortTh
                  label="Dispatcher"
                  col="dispatcher"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <SortTh
                  label="Submitted"
                  col="submitted"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Every claim received, including ones later denied"
                />
                <SortTh
                  label="Approved"
                  col="approved"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Count and amount. Denied is left out."
                />
                <th className="px-3 py-3 font-bold">Manually added</th>
                <SortTh
                  label="Paid"
                  col="paid"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Paid count and amount collected."
                />
                <SortTh
                  label="Rate %"
                  col="collectionRate"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                  title="Paid claims divided by detention approved. Denied is left out."
                />
                <SortTh
                  label="Still open"
                  col="open"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <SortTh
                  label="Open $"
                  col="openAmount"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <th className="px-3 py-3 font-bold">Answered</th>
                <th className="px-3 py-3 font-bold">Not answered</th>
                <SortTh
                  label="Compliance %"
                  col="compliance"
                  sortKey={sortKey}
                  sortDir={sortDir}
                  onSort={onSort}
                />
                <th className="px-3 py-3 font-bold" title="$25 for each unanswered email">
                  Total fines
                </th>
                <th className="px-3 py-3 font-bold">N/A</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => {
                const open = openName === r.dispatcher;
                const trend = trends[r.dispatcher];
                const scored = complianceFor(compliance, r.dispatcher, summaryFilters);
                return (
                <Fragment key={r.dispatcher}>
                <tr className="hover:bg-slate-50/80">
                  <td
                    className="truncate px-3 py-3 font-medium sm:px-4"
                    title={r.dispatcher}
                  >
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void toggleDispatcher(r.dispatcher)}
                        className="inline-flex min-w-0 max-w-full items-center gap-1 text-left text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                      >
                        <ChevronDown
                          size={14}
                          className={clsx(
                            "shrink-0 text-slate-400",
                            open && "rotate-180"
                          )}
                        />
                        <span className="truncate">{r.dispatcher}</span>
                      </button>
                      <DispatcherComplianceReportButton
                        dispatcher={r.dispatcher}
                        items={complianceItemsFor(compliance, r.dispatcher, summaryFilters)}
                        range={exportRange}
                        summaryFilters={summaryFilters}
                      />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {r.submitted}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {countMoney(r.approved, r.approvedAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {countMoney(r.manual, r.manualAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-emerald-700 sm:px-4">
                    {countMoney(r.paid, r.collectedAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {r.collectionRate}%
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {r.open}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {money(r.openAmount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-emerald-700 sm:px-4">
                    {complianceFor(compliance, r.dispatcher, summaryFilters).answered}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-rose-700 sm:px-4">
                    {complianceFor(compliance, r.dispatcher, summaryFilters).notAnswered}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {complianceFor(compliance, r.dispatcher, summaryFilters).rate}%
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums text-rose-700 sm:px-4">
                    {money(unansweredFine(r.dispatcher))}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums sm:px-4">
                    {scored.na}
                  </td>
                </tr>
                {open ? (
                  <tr className="bg-slate-50/80">
                    <td colSpan={13} className="px-4 py-3">
                      <DispatcherEmails
                        dispatcher={r.dispatcher}
                        items={complianceItemsFor(compliance, r.dispatcher, summaryFilters)}
                        exportRange={exportRange}
                        summaryFilters={summaryFilters}
                      />
                      <DispatcherCollectionTrend
                        trend={trend}
                        trendError={trendError}
                        openMonth={openMonth}
                        setOpenMonth={setOpenMonth}
                      />
                    </td>
                  </tr>
                ) : null}
                </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

type CustomerSortKey =
  | "name"
  | "detentions"
  | "paidDetentions"
  | "hours"
  | "billed"
  | "received"
  | "rate";

function CustomersBilledTable({ rows }: { rows: DetentionPartyRow[] }) {
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<CustomerSortKey>("billed");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const onSort = (col: CustomerSortKey) => {
    if (sortKey === col) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(col);
      setSortDir(col === "name" ? "asc" : "desc");
    }
  };

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const base = !needle
      ? rows
      : rows.filter((r) => r.name.toLowerCase().includes(needle));
    const mul = sortDir === "asc" ? 1 : -1;
    return [...base].sort((a, b) =>
      sortKey === "name"
        ? mul * a.name.localeCompare(b.name)
        : mul * (a[sortKey] - b[sortKey])
    );
  }, [rows, q, sortKey, sortDir]);

  return (
    <div className="xxii-card min-w-0 overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Customers by detention billed
          </h2>
          <p className="mt-0.5 max-w-xl text-xs text-muted-foreground">
            Detentions = approved claims (non-denied) per customer. Paid shows how
            many of those were paid. Missing customer names are filled from
            bill-to email when possible. Names are merged when they only differ
            by Inc, LLC, or Logistics. Needs attention marks the three largest
            gaps between billed and received.
          </p>
        </div>
        {rows.length ? (
          <div className="relative w-full shrink-0 sm:w-56">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find customer…"
              className="w-full rounded-lg border border-border bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:ring-2 focus:ring-[var(--xxii-brand,#1e4d9c)]"
            />
          </div>
        ) : null}
      </div>
      {!rows.length ? (
        <div className="p-6 text-sm text-muted-foreground">No data yet.</div>
      ) : (
        <>
        <div className="max-h-[55dvh] space-y-2 overflow-y-auto p-3 xl:hidden">
          {filtered.map((r) => (
            <div key={r.name} className="rounded-xl border border-border p-3">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span className="min-w-0">{r.name}</span>
                {r.needsAttention ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">Needs attention</span>
                ) : null}
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs sm:grid-cols-3">
                <div><dt className="text-slate-500">Detentions</dt><dd>{r.detentions}</dd></div>
                <div><dt className="text-slate-500">Paid</dt><dd>{r.paidDetentions}</dd></div>
                <div><dt className="text-slate-500">Hours</dt><dd>{r.hours}</dd></div>
                <div><dt className="text-slate-500">Billed</dt><dd>{money(r.billed)}</dd></div>
                <div><dt className="text-slate-500">Received</dt><dd>{money(r.received)}</dd></div>
                <div><dt className="text-slate-500">Rate</dt><dd>{r.rate}%</dd></div>
              </dl>
            </div>
          ))}
        </div>
        <div className={clsx("hidden min-w-0 xl:block", tableScrollY)}>
          <table className="w-full min-w-[44rem] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <SortTh label="Name" col="name" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                <SortTh label="Detentions" col="detentions" sortKey={sortKey} sortDir={sortDir} onSort={onSort} title="Approved (non-denied) claims" />
                <SortTh label="Paid" col="paidDetentions" sortKey={sortKey} sortDir={sortDir} onSort={onSort} title="Paid detention claims" />
                <SortTh label="Hours" col="hours" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                <SortTh label="Billed" col="billed" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                <SortTh label="Received" col="received" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
                <SortTh label="Rate" col="rate" sortKey={sortKey} sortDir={sortDir} onSort={onSort} />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) => (
                <tr key={r.name} className="hover:bg-slate-50/80">
                  <td className="px-4 py-2 font-medium">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{r.name}</span>
                      {r.needsAttention ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-900">
                          Needs attention
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-2 tabular-nums">{r.detentions}</td>
                  <td className="px-4 py-2 tabular-nums">{r.paidDetentions}</td>
                  <td className="px-4 py-2 tabular-nums">{r.hours}</td>
                  <td className="px-4 py-2 tabular-nums">{money(r.billed)}</td>
                  <td className="px-4 py-2 tabular-nums">{money(r.received)}</td>
                  <td className="px-4 py-2 tabular-nums">{r.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

function weeksInMonth(
  weeks: DetentionPeriodSummary[],
  ym: string
): DetentionPeriodSummary[] {
  return weeks.filter((week) => (week.hint || "").slice(0, 7) === ym);
}

function MonthWeekBoard({
  months,
  weeks,
  compliance,
  filterQuery,
}: {
  months: DetentionPeriodSummary[];
  weeks: DetentionPeriodSummary[];
  compliance: DetentionComplianceGroup[];
  filterQuery: string;
}) {
  const [openMonths, setOpenMonths] = useState<Set<string>>(new Set());

  const toggleMonth = (key: string) => {
    setOpenMonths((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-3">
      <div className="xxii-card min-w-0 overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-base font-semibold text-foreground">By month</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            One date per claim (email received, or created if no email).
            Submitted = Not denied + Denied. Email detentions = Not denied −
            Manually added (not denied). Answered + Not answered + N/A =
            Email detentions. Denied hand-entered claims count in Denied only.
            No $25 fine when OpenRoad has detention on that load (even with no
            email reply). Hand-entered is
            not scored or fined.
          </p>
        </div>
        {!months.length ? (
          <div className="p-6 text-sm text-muted-foreground">No data yet.</div>
        ) : (
          <div className={tableScrollY}>
            <table className="w-full min-w-[80rem] text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-3 font-medium">Month</th>
                  <th className="px-3 py-3 font-medium">Submitted</th>
                  <th className="px-3 py-3 font-medium">Not denied</th>
                  <th className="px-3 py-3 font-medium">Denied</th>
                  <th className="px-3 py-3 font-medium">Email detentions</th>
                  <th className="px-3 py-3 font-medium">Manually added</th>
                  <th className="px-3 py-3 font-medium">Paid</th>
                  <th className="px-3 py-3 font-medium">Rate %</th>
                  <th className="px-3 py-3 font-medium">Still open</th>
                  <th className="px-3 py-3 font-medium">Open $</th>
                  <th className="px-3 py-3 font-medium">Answered</th>
                  <th className="px-3 py-3 font-medium">Not answered</th>
                  <th className="px-3 py-3 font-medium">Compliance %</th>
                  <th className="px-3 py-3 font-medium">Total fines</th>
                  <th className="px-3 py-3 font-medium">N/A</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {months.map((month) => {
                  const open = openMonths.has(month.key);
                  const monthWeeks = weeksInMonth(weeks, month.key);
                  const emailCount = detentionEmailPoolCount(
                    month.approved,
                    month.manual,
                    month.email
                  );
                  const answered = month.complianceAnswered ?? 0;
                  const notAnswered = month.complianceNotAnswered ?? 0;
                  const na = month.complianceNa ?? 0;
                  const rate = month.complianceRate ?? 0;
                  const fine = month.complianceFine ?? 0;
                  return (
                    <Fragment key={month.key}>
                      <tr className={clsx(month.isCurrent && "bg-sky-50")}>
                        <td className="px-3 py-3 font-medium">
                          <button
                            type="button"
                            onClick={() => toggleMonth(month.key)}
                            className="inline-flex items-center gap-1 text-left text-[var(--xxii-brand,#1e4d9c)]"
                          >
                            <ChevronDown
                              size={14}
                              className={clsx("shrink-0 text-slate-400", open && "rotate-180")}
                            />
                            <span>{month.label}</span>
                          </button>
                        </td>
                        <td className="px-3 py-3 tabular-nums">{month.submitted}</td>
                        <td className="px-3 py-3 tabular-nums">
                          {countMoney(month.approved, month.approvedAmount)}
                        </td>
                        <td className="px-3 py-3 tabular-nums text-slate-600">
                          {month.submitted - month.approved}
                        </td>
                        <td className="px-3 py-3 tabular-nums font-semibold text-slate-800">
                          {emailCount}
                        </td>
                        <td className="px-3 py-3 tabular-nums text-slate-700">
                          {countMoney(month.manual, month.manualAmount)}
                        </td>
                        <td className="px-3 py-3 tabular-nums text-emerald-700">
                          {countMoney(month.paid, month.collectedAmount)}
                        </td>
                        <td className="px-3 py-3 tabular-nums">{month.collectionRate}%</td>
                        <td className="px-3 py-3 tabular-nums">{month.open}</td>
                        <td className="px-3 py-3 tabular-nums">{money(month.openAmount)}</td>
                        <td className="px-3 py-3 tabular-nums text-emerald-700">{answered}</td>
                        <td className="px-3 py-3 tabular-nums text-rose-700">{notAnswered}</td>
                        <td className="px-3 py-3 tabular-nums">{rate}%</td>
                        <td className="px-3 py-3 tabular-nums text-rose-700">{money(fine)}</td>
                        <td className="px-3 py-3 tabular-nums">{na}</td>
                      </tr>
                      {open ? (
                        <tr className="bg-slate-50/80">
                          <td colSpan={15} className="px-4 py-3">
                            <SummaryTable
                              title="By week"
                              rows={monthWeeks}
                              kind="week"
                              filterQuery={filterQuery}
                              compliance={compliance}
                              submittedHint="Total claims received during each week below, including denied."
                              collectedHint="Total amount collected for those claims."
                              weekLimitNote="Weeks are Tuesday–Monday, the same as Gross Profit."
                              currentBadge="Current week"
                            />
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function DetentionSummaryView() {
  const [weeks, setWeeks] = useState<DetentionPeriodSummary[]>([]);
  const [months, setMonths] = useState<DetentionPeriodSummary[]>([]);
  const [dispatchers, setDispatchers] = useState<DetentionDispatcherSummary[]>(
    []
  );
  const [customers, setCustomers] = useState<DetentionPartyRow[]>([]);
  const [dispatcherOptions, setDispatcherOptions] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([...DETENTION_STATUSES]);
  const [days, setDays] = useState(90);
  const [status, setStatus] = useState("all");
  const [dispatcher, setDispatcher] = useState("all");
  const [customer, setCustomer] = useState("all");
  const [paid, setPaid] = useState("all");
  const [customerOptions, setCustomerOptions] = useState<string[]>([]);
  const [emailDate, setEmailDate] = useState("");
  const [emailYear, setEmailYear] = useState("");
  const [emailMonthPart, setEmailMonthPart] = useState("");
  const [emailFrom, setEmailFrom] = useState("");
  const [emailTo, setEmailTo] = useState("");
  const [compliance, setCompliance] = useState<DetentionComplianceGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const sp = new URLSearchParams();
      sp.set("days", String(days));
      if (status !== "all") sp.set("status", status);
      if (dispatcher !== "all") sp.set("dispatcher", dispatcher);
      if (customer !== "all") sp.set("customer", customer);
      if (paid !== "all") sp.set("paid", paid);
      appendDetentionEmailSearchParams(sp, {
        emailDate,
        emailYear,
        emailMonthPart,
        emailFrom,
        emailTo,
      });
      const res = await fetch(`/api/detention/summary?${sp.toString()}`, {
        credentials: "include",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to load summary");
      }
      setWeeks(json.data.weeks || []);
      setMonths(json.data.months || []);
      setDispatchers(json.data.dispatchers || []);
      setCustomers(json.data.customers || []);
      const opts = json.data.filterOptions;
      if (opts?.dispatchers?.length) setDispatcherOptions(opts.dispatchers);
      if (opts?.customers?.length) setCustomerOptions(opts.customers);
      if (opts?.statuses?.length) setStatuses(opts.statuses);
      setCompliance(json.data.complianceGroups || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [
    days,
    status,
    dispatcher,
    customer,
    paid,
    emailDate,
    emailYear,
    emailMonthPart,
    emailFrom,
    emailTo,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const rangeYear = useMemo(
    () => detentionRangeYear(emailFrom, emailTo),
    [emailFrom, emailTo]
  );

  const clearMonthFilters = () => {
    setEmailYear("");
    setEmailMonthPart("");
  };

  const clearFilters = () => {
    setDays(90);
    setStatus("all");
    setDispatcher("all");
    setCustomer("all");
    setPaid("all");
    setEmailDate("");
    clearMonthFilters();
    setEmailFrom("");
    setEmailTo("");
  };

  const filtersActive =
    days !== 90 ||
    status !== "all" ||
    dispatcher !== "all" ||
    customer !== "all" ||
    paid !== "all" ||
    Boolean(emailDate) ||
    Boolean(emailYear) ||
    Boolean(emailFrom || emailTo);

  const filterQuery = useMemo(() => {
    const sp = new URLSearchParams();
    sp.set("days", String(days));
    if (status !== "all") sp.set("status", status);
    if (dispatcher !== "all") sp.set("dispatcher", dispatcher);
    if (customer !== "all") sp.set("customer", customer);
    if (paid !== "all") sp.set("paid", paid);
    appendDetentionEmailSearchParams(sp, {
      emailDate,
      emailYear,
      emailMonthPart,
      emailFrom,
      emailTo,
    });
    return sp.toString();
  }, [
    days,
    status,
    dispatcher,
    customer,
    paid,
    emailDate,
    emailYear,
    emailMonthPart,
    emailFrom,
    emailTo,
  ]);

  const exportRange = useMemo(() => {
    const from = emailFrom || undefined;
    const to = emailTo || undefined;
    const emailMonth =
      emailYear && emailMonthPart
        ? `${emailYear}-${emailMonthPart}`
        : undefined;
    return { from, to, emailMonth };
  }, [emailFrom, emailTo, emailYear, emailMonthPart]);

  const summaryFilters = useMemo(
    () => parseFilters(new URLSearchParams(filterQuery)),
    [filterQuery]
  );

  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Detention reporting
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Submitted vs collected by week, month, and dispatcher.
          </p>
        </div>
        <Link
          href="/detention"
          className="text-sm font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
        >
          ← Back to board
        </Link>
      </div>

      <div className="xxii-card min-w-0 overflow-hidden">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Filter size={14} className="text-slate-400" />
              Filters
            </div>
            {filtersActive ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-slate-500 underline hover:text-slate-800"
              >
                Reset to last 90 days
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            <FilterControl label="Window">
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className={filterControlClass}
                title="Date window"
              >
                <option value={90}>Last 90 days</option>
                <option value={30}>Last 30 days</option>
                <option value={180}>Last 180 days</option>
                <option value={365}>Last 12 months</option>
                <option value={0}>All time</option>
              </select>
            </FilterControl>
            <FilterControl label="Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={filterControlClass}
              >
                <option value="all">All statuses</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="Dispatcher">
              <select
                value={dispatcher}
                onChange={(e) => setDispatcher(e.target.value)}
                className={filterControlClass}
              >
                <option value="all">All dispatchers</option>
                {dispatcherOptions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="Customer">
              <select
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                className={filterControlClass}
              >
                <option value="all">All customers</option>
                {customerOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="Paid">
              <select
                value={paid}
                onChange={(e) => setPaid(e.target.value)}
                className={filterControlClass}
              >
                <option value="all">Paid and unpaid</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Not paid</option>
              </select>
            </FilterControl>
            <FilterControl label="Email date">
              <div className="flex h-9 items-center gap-1.5">
                <input
                  type="date"
                  value={emailDate}
                  onChange={(e) => {
                    setEmailDate(e.target.value);
                    clearMonthFilters();
                    setEmailFrom("");
                    setEmailTo("");
                  }}
                  className={clsx(filterControlClass, "min-w-0 flex-1")}
                  title="Show claims received on this date"
                />
                {emailDate ? (
                  <button
                    type="button"
                    onClick={() => setEmailDate("")}
                    className="shrink-0 text-xs text-slate-500 underline hover:text-slate-800"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </FilterControl>
            <FilterControl label="Year">
              <select
                value={emailYear}
                onChange={(e) => {
                  setEmailYear(e.target.value);
                  if (!e.target.value) setEmailMonthPart("");
                  setEmailDate("");
                  setEmailFrom("");
                  setEmailTo("");
                }}
                className={filterControlClass}
              >
                <option value="">Any year</option>
                {detentionFilterYears().map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="Month">
              <select
                value={emailMonthPart}
                disabled={!emailYear}
                onChange={(e) => {
                  setEmailMonthPart(e.target.value);
                  setEmailDate("");
                  setEmailFrom("");
                  setEmailTo("");
                }}
                className={filterControlClass}
              >
                <option value="">
                  {emailYear ? "Whole year" : "Pick year first"}
                </option>
                {DETENTION_FILTER_MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="Range year">
              <select
                value={rangeYear}
                onChange={(e) => {
                  const y = e.target.value;
                  if (!y) {
                    setEmailFrom("");
                    setEmailTo("");
                    return;
                  }
                  const { from, to } = detentionCalendarYearRange(y);
                  setEmailFrom(from);
                  setEmailTo(to);
                  setEmailDate("");
                  clearMonthFilters();
                }}
                className={filterControlClass}
                title="Set From/To to this calendar year"
              >
                <option value="">Custom range</option>
                {detentionFilterYears().map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </FilterControl>
            <FilterControl label="From" className="sm:col-span-1">
              <input
                type="date"
                value={emailFrom}
                onChange={(e) => {
                  setEmailFrom(e.target.value);
                  setEmailDate("");
                  clearMonthFilters();
                }}
                className={filterControlClass}
              />
            </FilterControl>
            <FilterControl label="To">
              <input
                type="date"
                value={emailTo}
                onChange={(e) => {
                  setEmailTo(e.target.value);
                  setEmailDate("");
                  clearMonthFilters();
                }}
                className={filterControlClass}
              />
            </FilterControl>
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 text-sm text-rose-600">
          <AlertCircle size={16} />
          {error}
        </div>
      ) : null}

      {loading ? (
        <SkeletonSummaryCards count={3} />
      ) : (
        <>
          <MonthWeekBoard
            months={months}
            weeks={weeks}
            compliance={compliance}
            filterQuery={filterQuery}
          />
          <DispatcherTable
            rows={dispatchers}
            filterQuery={filterQuery}
            compliance={compliance}
            exportRange={exportRange}
            summaryFilters={summaryFilters}
          />
          <DetentionComplianceView
            part="dispatcher"
            trajectoryOnly
            filterQuery={filterQuery}
            exportFrom={exportRange.from}
            exportTo={exportRange.to}
          />
          <CustomersBilledTable rows={customers} />
        </>
      )}
    </div>
  );
}
