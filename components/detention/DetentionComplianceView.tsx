"use client";



import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Search,
  X,
} from "lucide-react";
import {
  DISPATCHER_UNANSWERED_FINE,
  replyWithinComplianceWindow,
} from "@/lib/detention/compliance";
import type {
  DetentionComplianceGroup,
  DetentionComplianceWeek,
} from "@/lib/detention/types";
import { parseFilters } from "@/app/api/detention/summary/route";
import { downloadDispatcherComplianceCsv } from "@/lib/detention/exportCompliance";
import { gmailSearchUrl } from "@/lib/detention/gmailLinks";
import { complianceItemMonthKey } from "@/lib/detention/periodBuckets";



function money(n: number | null | undefined) {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function OpenRoadLoadLine({
  loadNumber,
  loadLink,
}: {
  loadNumber: string | null;
  loadLink: string | null;
}) {
  if (loadLink && loadNumber) {
    return (
      <>
        Load{" "}
        <a
          href={loadLink}
          target="_blank"
          rel="noreferrer"
          title="Open load in OpenRoad"
          className="font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
        >
          {loadNumber}
        </a>
      </>
    );
  }
  return <>Load {loadNumber || "—"}</>;
}



function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function exportUnanswered(groups: DetentionComplianceGroup[]) {
  const lines = [
    ["Dispatcher", "Email date", "Customer", "Load", "Driver", "Amount", "Fine", "Thread"],
  ];
  for (const group of groups) {
    for (const item of group.items) {
      if (item.dispatcherCompliance !== "missed") continue;
      lines.push([
        group.dispatcher,
        item.emailDate ? item.emailDate.slice(0, 10) : "",
        item.customer || "",
        item.loadNumber || "",
        item.driverName || "",
        item.amount == null ? "" : String(item.amount),
        String(DISPATCHER_UNANSWERED_FINE),
        item.threadUrl ||
          gmailSearchUrl({
            loadNumber: item.loadNumber,
            shipmentNumber: item.shipmentNumber,
          }) ||
          "",
      ]);
    }
  }
  const csv = lines
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "unanswered-detentions.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function formatWhen(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()} ${String(
    d.getHours()
  ).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}



function compliancePct(ok: number, total: number, na: number) {
  const scored = total - na;
  if (scored <= 0) return null;
  return Math.round((ok / scored) * 1000) / 10;
}

export function GeneralComplianceMark({
  within48h,
  repliedAt,
  emailDate,
}: {
  within48h: string | null | undefined;
  repliedAt: string | null;
  emailDate: string | null;
}) {
  const late =
    repliedAt &&
    emailDate &&
    !replyWithinComplianceWindow(emailDate, repliedAt);
  if (repliedAt) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800 ring-1 ring-sky-200"
        title={
          late
            ? "The thread was answered after 48 hours"
            : "The thread was answered"
        }
      >
        <Check size={12} /> {late ? "Answered late" : "Answered"}
      </span>
    );
  }
  if (within48h === "missed") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200"
        title="No reply in the thread"
      >
        <X size={12} /> Not answered
      </span>
    );
  }
  if (within48h === "pending") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200"
        title="Still inside the 48-hour window"
      >
        Waiting
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200"
      title="Not scored"
    >
      N/A
    </span>
  );
}

export function ComplianceMark({
  value,
  audience = "dispatcher",
}: {
  value: string | null | undefined;
  audience?: "dispatcher" | "ar";
}) {
  if (value === "ok") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"
        title={
          audience === "ar"
            ? "ar@ emailed within 48 hours of the dispatcher or Art reply"
            : "Dispatcher or Art replied — counted as compliance"
        }
      >
        <Check size={12} /> {audience === "ar" ? "AR replied ≤48h" : "Compliant"}
      </span>
    );
  }
  if (value === "missed") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
        title="No dispatcher or Art reply within 48 hours"
      >
        <X size={12} /> No reply ≤48h
      </span>
    );
  }
  if (value === "pending") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200"
        title="Still inside the 48-hour window"
      >
        Waiting (48h window)
      </span>
    );
  }
  if (value === "no_follow_up") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-800 ring-1 ring-orange-200"
        title="Dispatcher or Art answered, but ar@ did not email within 48 hours"
      >
        No follow up ≤48h
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200"
      title="Detention added manually, no email. Not counted in the compliance percent."
    >
      N/A
    </span>
  );
}



type StatusFilter = "all" | "ok" | "missed" | "pending" | "no_follow_up" | "n/a";



function rangeFromQuery(filterQuery: string): { from: string; to: string } {
  const sp = new URLSearchParams(filterQuery);
  return {
    from: sp.get("emailFrom") || "",
    to: sp.get("emailTo") || "",
  };
}

export function DetentionComplianceView({
  part = "ar",
  trajectoryOnly = false,
  filterQuery = "",
  exportFrom: exportFromProp,
  exportTo: exportToProp,
}: {
  part?: "dispatcher" | "ar";
  trajectoryOnly?: boolean;
  /** When set (Summary page), compliance + trajectory respect the same filters. */
  filterQuery?: string;
  exportFrom?: string;
  exportTo?: string;
}) {
  const [groups, setGroups] = useState<DetentionComplianceGroup[]>([]);
  const [weeks, setWeeks] = useState<DetentionComplianceWeek[]>([]);
  const [ar, setAr] = useState<DetentionComplianceGroup | null>(null);
  const [arFilter, setArFilter] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [month, setMonth] = useState("all");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);
  const initialRange = rangeFromQuery(filterQuery);
  const [exportFrom, setExportFrom] = useState(
    exportFromProp || initialRange.from
  );
  const [exportTo, setExportTo] = useState(exportToProp || initialRange.to);

  useEffect(() => {
    const next = rangeFromQuery(filterQuery);
    if (exportFromProp) setExportFrom(exportFromProp);
    else if (next.from) setExportFrom(next.from);
    if (exportToProp) setExportTo(exportToProp);
    else if (next.to) setExportTo(next.to);
  }, [filterQuery, exportFromProp, exportToProp]);



  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const url = filterQuery
          ? `/api/detention/compliance?${filterQuery}`
          : "/api/detention/compliance";
        const res = await fetch(url, {
          credentials: "include",
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json.error || "Failed to load compliance");
        }
        if (cancelled) return;
        const next = (json.data.groups || []) as DetentionComplianceGroup[];
        setGroups(next);
        setWeeks((json.data.weeks || []) as DetentionComplianceWeek[]);
        setAr((json.data.ar || null) as DetentionComplianceGroup | null);
        if (next.length) {
          setSelectedKey(next[0].dispatcher.toLowerCase());
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [filterQuery]);



  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (q) {
        const hay = `${g.dispatcher} ${g.dispatcherEmail || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (statusFilter === "all") return true;
      if (statusFilter === "ok") return g.ok > 0;
      if (statusFilter === "missed") return g.missed > 0;
      if (statusFilter === "pending") return g.pending > 0;
      if (statusFilter === "n/a") return g.na > 0;
      return true;
    });
  }, [groups, search, statusFilter]);



  useEffect(() => {
    if (!filtered.length) {
      setSelectedKey(null);
      return;
    }
    if (
      !selectedKey ||
      !filtered.some((g) => g.dispatcher.toLowerCase() === selectedKey)
    ) {
      setSelectedKey(filtered[0].dispatcher.toLowerCase());
    }
  }, [filtered, selectedKey]);

  useEffect(() => {
    setMonth("all");
  }, [selectedKey]);



  const selected = filtered.find(
    (g) => g.dispatcher.toLowerCase() === selectedKey
  );



  const visibleItems = useMemo(() => {
    if (!selected) return [];
    return selected.items.filter((item) => {
      if (month !== "all" && complianceItemMonthKey(item) !== month) return false;
      if (statusFilter === "all") return true;
      const c = (item.dispatcherCompliance || "n/a").toLowerCase();
      return c === statusFilter;
    });
  }, [selected, statusFilter, month]);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>();
    for (const item of selected?.items || []) {
      const key = complianceItemMonthKey(item);
      if (key) keys.add(key);
    }
    return [...keys].sort((a, b) => b.localeCompare(a));
  }, [selected]);

  const fineTotal = visibleItems.filter(
    (item) => item.dispatcherCompliance === "missed"
  ).length * DISPATCHER_UNANSWERED_FINE;



  const totals = useMemo(() => {
    return groups.reduce(
      (acc, g) => {
        acc.total += g.total;
        acc.ok += g.ok;
        acc.missed += g.missed;
        acc.pending += g.pending;
        acc.na += g.na;
        return acc;
      },
      { total: 0, ok: 0, missed: 0, pending: 0, na: 0 }
    );
  }, [groups]);



  return (
    <div className="w-full min-w-0 max-w-full space-y-4 overflow-x-hidden">
      {trajectoryOnly ? null : <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            {part === "dispatcher" ? "Dispatcher compliance" : "AR compliance"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {part === "dispatcher"
              ? "Pick a dispatcher on the left. Hand-added is not answered or unanswered. No reply after 48h is not answered ($25) unless OpenRoad has detention on that load."
              : "AR has 48 hours to reply after the dispatcher or Art replies."}
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {part === "dispatcher" ? (
            <>
              <label className="flex items-center gap-1 text-xs text-slate-600">
                From
                <input
                  type="date"
                  value={exportFrom}
                  onChange={(e) => setExportFrom(e.target.value)}
                  className="rounded border border-border px-2 py-1 text-xs"
                />
              </label>
              <label className="flex items-center gap-1 text-xs text-slate-600">
                To
                <input
                  type="date"
                  value={exportTo}
                  onChange={(e) => setExportTo(e.target.value)}
                  className="rounded border border-border px-2 py-1 text-xs"
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  downloadDispatcherComplianceCsv(
                    groups,
                    {
                      from: exportFrom || undefined,
                      to: exportTo || undefined,
                    },
                    filterQuery
                      ? parseFilters(new URLSearchParams(filterQuery))
                      : undefined
                  )
                }
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Export compliance report
              </button>
              <button
                type="button"
                onClick={() => exportUnanswered(groups)}
                className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Export unanswered
              </button>
            </>
          ) : null}
          {part === "ar" ? (
            <Link
              href="/detention"
              className="text-sm font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
            >
              ← Back to board
            </Link>
          ) : null}
        </div>
      </div>}

      {part === "dispatcher" && !loading && weeks.length ? (
        <div className="xxii-card overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-900">
              Weekly trajectory
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Detention emails each Monday–Sunday week. Answered means the
              dispatcher or Art replied. Denied claims and detentions added by
              hand are left out. A hand-added row is not an email, so it is not
              counted as not answered.
            </p>
          </div>
          <div className="max-h-[40dvh] min-w-0 overflow-auto overscroll-x-contain">
            <table className="w-full min-w-[36rem] text-left text-xs sm:text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Week</th>
                  <th className="px-4 py-2 font-medium">Received</th>
                  <th className="px-4 py-2 font-medium">Answered</th>
                  <th className="px-4 py-2 font-medium">Not answered</th>
                  <th className="px-4 py-2 font-medium">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {weeks.map((w) => {
                  const pct = w.received
                    ? Math.round((w.answered / w.received) * 1000) / 10
                    : 0;
                  return (
                    <tr key={w.key}>
                      <td className="px-4 py-2 font-medium">{w.label}</td>
                      <td className="px-4 py-2 tabular-nums">{w.received}</td>
                      <td className="px-4 py-2 tabular-nums text-emerald-700">
                        {w.answered}
                      </td>
                      <td className="px-4 py-2 tabular-nums text-rose-700">
                        {w.unanswered}
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${Math.min(100, pct)}%` }}
                            />
                          </div>
                          <span className="tabular-nums text-xs text-slate-600">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {part === "dispatcher" && !trajectoryOnly && !loading && groups.length ? (
        <section className="xxii-card overflow-hidden">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-base font-semibold text-foreground">
              Dispatcher compliance
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              These counts are for the dispatchers below. N/A is a detention
              added by hand with no email. It is not part of the compliance
              percent and it is not an unanswered email.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {[
                { label: "Detentions", value: totals.total },
                { label: "Compliant", value: totals.ok, tone: "good" },
                { label: "Missed", value: totals.missed, tone: "risk" },
                { label: "Pending", value: totals.pending, tone: "warn" },
                { label: "N/A", value: totals.na },
              ].map((c) => (
                <div key={c.label} className="rounded-lg bg-slate-50 px-3 py-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    {c.label}
                  </div>
                  <div
                    className={clsx(
                      "text-xl font-bold tabular-nums",
                      c.tone === "good" && "text-emerald-700",
                      c.tone === "risk" && "text-rose-700",
                      c.tone === "warn" && "text-amber-700"
                    )}
                  >
                    {c.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 border-b border-border px-4 py-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dispatcher name or email…"
            className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[var(--xxii-brand,#1e4d9c)]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All"],
              ["missed", "Missed"],
              ["ok", "Compliant"],
              ["pending", "Pending"],
              ["n/a", "N/A"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setStatusFilter(value)}
              className={clsx(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                statusFilter === value
                  ? "bg-[var(--xxii-brand,#1e4d9c)] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="flex items-center gap-2 text-sm text-rose-600">
          <AlertCircle size={16} />
          {error}
        </div>
      ) : null}



      {loading ? (
        <div
          className="grid gap-3 lg:grid-cols-[280px_minmax(0,1fr)]"
          aria-busy="true"
          aria-label="Loading compliance"
        >
          <div className="xxii-card space-y-2 p-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="xxii-skeleton h-10 w-full rounded-lg" />
            ))}
          </div>
          <div className="xxii-card space-y-3 p-4">
            <div className="xxii-skeleton h-5 w-40 rounded" />
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="xxii-skeleton h-14 w-full rounded-lg" />
            ))}
          </div>
        </div>
      ) : null}



      {!loading && !filtered.length ? (
        <div className="xxii-card p-8 text-sm text-muted-foreground">
          No dispatchers match this search/filter.
        </div>
      ) : null}



      {!loading && filtered.length ? (
        <div className="grid min-w-0 gap-3 xl:grid-cols-[240px_minmax(0,1fr)] xl:items-start">
          <aside className="xxii-card max-h-[40dvh] min-w-0 overflow-y-auto xl:sticky xl:top-4 xl:max-h-[min(70dvh,720px)]">
            <div className="sticky top-0 z-10 border-b border-border bg-card px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Dispatchers ({filtered.length})
            </div>
            <ul className="divide-y divide-border">
              {filtered.map((g) => {
                const key = g.dispatcher.toLowerCase();
                const active = key === selectedKey;
                return (
                  <li key={g.dispatcher}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedKey(key);
                        setExpanded(true);
                      }}
                      className={clsx(
                        "flex w-full flex-col gap-1 px-3 py-2.5 text-left transition",
                        active
                          ? "bg-sky-50"
                          : "hover:bg-slate-50"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {g.dispatcher}
                        </span>
                        <span className="text-[11px] tabular-nums text-slate-500">
                          {g.total}
                        </span>
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {g.dispatcherEmail || "No email on file"}
                      </div>
                      <div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-emerald-500"
                            style={{
                              width: `${Math.min(
                                100,
                                compliancePct(g.ok, g.total, g.na) ?? 0
                              )}%`,
                            }}
                          />
                        </div>
                        <div className="mt-0.5 text-[10px] font-semibold text-emerald-700">
                          {compliancePct(g.ok, g.total, g.na) ?? "—"}
                          % compliance
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 text-[10px] font-semibold">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                          ✓ {g.ok}
                        </span>
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-rose-700">
                          ✗ {g.missed}
                        </span>
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
                          {g.pending}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                          N/A {g.na}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>



          <section className="xxii-card min-w-0 max-w-full overflow-hidden">
            {selected ? (
              <>
                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  className="flex w-full items-start justify-between gap-3 border-b border-border px-4 py-3 text-left"
                >
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      {selected.dispatcher}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {selected.dispatcherEmail || "No email on file"} ·{" "}
                      {visibleItems.length} detention
                      {visibleItems.length === 1 ? "" : "s"} shown
                      {statusFilter !== "all"
                        ? ` (filtered: ${statusFilter})`
                        : ""}{" "}
                      · totals ✓{selected.ok} ✗{selected.missed} pending{" "}
                      {selected.pending} N/A {selected.na}
                      {selected.na > 0 ? (
                        <span className="text-rose-600">
                          {" "}
                          (detention added manually, no email)
                        </span>
                      ) : null}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>



                {expanded ? (
                  <div className="max-h-[55dvh] min-w-0 overflow-auto">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
                      <label className="flex items-center gap-2 text-xs text-slate-600">
                        Month
                        <select
                          value={month}
                          onChange={(e) => setMonth(e.target.value)}
                          className="rounded-lg border border-border bg-background px-2 py-1 text-sm"
                        >
                          <option value="all">All months</option>
                          {monthOptions.map((key) => (
                            <option key={key} value={key}>
                              {monthLabel(key)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="text-sm font-semibold text-slate-800">
                        Total fine {money(fineTotal)}
                      </div>
                    </div>
                    <div className="space-y-2 p-3 xl:hidden">
                      {visibleItems.map((item) => (
                        <div key={item.id} className="rounded-xl border border-border p-3 text-xs">
                          <div className="font-semibold">{item.customer || "—"}</div>
                          <div className="text-slate-500">
                            <OpenRoadLoadLine loadNumber={item.loadNumber} loadLink={item.loadLink} />
                            {" · "}
                            {formatWhen(item.emailDate)}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <ComplianceMark value={item.dispatcherCompliance} />
                            <span>{item.dispatcherCompliance === "missed" ? money(DISPATCHER_UNANSWERED_FINE) : "No fine"}</span>
                            <span>{money(item.amount)}</span>
                          </div>
                        </div>
                      ))}
                      {!visibleItems.length ? (
                        <p className="py-6 text-center text-sm text-slate-500">No detentions for this filter.</p>
                      ) : null}
                    </div>
                    <table className="hidden w-full table-fixed text-left text-xs xl:table">
                      <thead className="sticky top-0 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-3 font-medium">Email date</th>
                          <th className="px-4 py-3 font-medium">
                            Customer / Load
                          </th>
                          <th className="px-4 py-3 font-medium">Driver</th>
                          <th className="px-4 py-3 font-medium">Amount</th>
                          <th className="px-4 py-3 font-medium">Compliance</th>
                          <th className="px-4 py-3 font-medium">Fine</th>
                          <th className="px-4 py-3 font-medium">Reply at</th>
                          <th className="px-4 py-3 font-medium">Thread</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {visibleItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50/80">
                            <td className="px-4 py-3 tabular-nums text-slate-700">
                              {formatWhen(item.emailDate)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-900">
                                {item.customer || "—"}
                              </div>
                              <div className="text-xs text-slate-500">
                                <OpenRoadLoadLine loadNumber={item.loadNumber} loadLink={item.loadLink} />
                                {item.shipmentNumber
                                  ? ` · Ship ${item.shipmentNumber}`
                                  : ""}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {item.driverName || "—"}
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              {money(item.amount)}
                            </td>
                            <td className="px-4 py-3">
                              <ComplianceMark
                                value={item.dispatcherCompliance}
                              />
                            </td>
                            <td className="px-4 py-3 tabular-nums">
                              {item.dispatcherCompliance === "missed"
                                ? money(DISPATCHER_UNANSWERED_FINE)
                                : "—"}
                            </td>
                            <td className="px-4 py-3 tabular-nums text-slate-600">
                              {formatWhen(item.dispatcherRepliedAt)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col gap-1">
                                {gmailSearchUrl({
                                  loadNumber: item.loadNumber,
                                  shipmentNumber: item.shipmentNumber,
                                }) ? (
                                  <a
                                    href={gmailSearchUrl({
                                      loadNumber: item.loadNumber,
                                      shipmentNumber: item.shipmentNumber,
                                    })!}
                                    target="_blank"
                                    rel="noreferrer"
                                    title="Opens this detention email in the Gmail account you are signed into"
                                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                                  >
                                    Thread <ExternalLink size={12} />
                                  </a>
                                ) : (
                                  "—"
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {!visibleItems.length ? (
                          <tr>
                            <td
                              colSpan={8}
                              className="px-4 py-8 text-center text-sm text-slate-500"
                            >
                              No detentions for this filter.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-4 py-6 text-sm text-muted-foreground">
                    Section collapsed — click the header to show full detention
                    details again.
                  </div>
                )}
              </>
            ) : null}
          </section>
        </div>
      ) : null}
        </section>
      ) : null}

      {part === "ar" && !loading && ar ? (
        <ArComplianceSection group={ar} filter={arFilter} onFilter={setArFilter} />
      ) : null}
    </div>
  );
}

function ArComplianceSection({
  group,
  filter,
  onFilter,
}: {
  group: DetentionComplianceGroup;
  filter: StatusFilter;
  onFilter: (value: StatusFilter) => void;
}) {
  const items = group.items.filter((item) => {
    if (filter === "all") return true;
    return (item.dispatcherCompliance || "n/a").toLowerCase() === filter;
  });
  return (
    <section className="xxii-card overflow-hidden">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-base font-semibold text-foreground">
          Accounts Receivable compliance
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {group.dispatcherEmail}. After a dispatcher or Art replies, ar@ has 48
          hours to email on the thread. A missing follow-up is AR, and the
          dispatcher who answered stays compliant.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4">
          {[
            { label: "On AR", value: group.total },
            { label: "AR replied ≤48h", value: group.ok, tone: "good" },
            { label: "No follow up ≤48h", value: group.noFollowUp, tone: "warn" },
            { label: "Pending", value: group.pending, tone: "warn" },
          ].map((c) => (
            <div key={c.label} className="rounded-lg bg-slate-50 px-3 py-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {c.label}
              </div>
              <div
                className={clsx(
                  "text-xl font-bold tabular-nums",
                  c.tone === "good" && "text-emerald-700",
                  c.tone === "warn" && "text-amber-700"
                )}
              >
                {c.value}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All"],
              ["no_follow_up", "No follow up ≤48h"],
              ["ok", "AR replied"],
              ["pending", "Pending"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => onFilter(value)}
              className={clsx(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                filter === value
                  ? "bg-[var(--xxii-brand,#1e4d9c)] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="max-h-[45dvh] min-w-0 overflow-auto">
        <table className="w-full table-fixed text-left text-xs sm:text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Email date</th>
              <th className="px-4 py-3 font-medium">Customer / Load</th>
              <th className="px-4 py-3 font-medium">Dispatcher</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">AR compliance</th>
              <th className="px-4 py-3 font-medium">Team reply</th>
              <th className="px-4 py-3 font-medium">Thread</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3 tabular-nums text-slate-700">
                  {formatWhen(item.emailDate)}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">
                    {item.customer || "—"}
                  </div>
                  <div className="text-xs text-slate-500">
                    <OpenRoadLoadLine loadNumber={item.loadNumber} loadLink={item.loadLink} />
                    {item.shipmentNumber ? ` · Ship ${item.shipmentNumber}` : ""}
                  </div>
                </td>
                <td className="px-4 py-3">{item.dispatcher || "—"}</td>
                <td className="px-4 py-3 tabular-nums">{money(item.amount)}</td>
                <td className="px-4 py-3">
                  <ComplianceMark value={item.dispatcherCompliance} audience="ar" />
                </td>
                <td className="px-4 py-3 tabular-nums text-slate-600">
                  {formatWhen(item.dispatcherRepliedAt)}
                </td>
                <td className="px-4 py-3">
                  {gmailSearchUrl({
                    loadNumber: item.loadNumber,
                    shipmentNumber: item.shipmentNumber,
                  }) ? (
                    <a
                      href={gmailSearchUrl({
                        loadNumber: item.loadNumber,
                        shipmentNumber: item.shipmentNumber,
                      })!}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--xxii-brand,#1e4d9c)] hover:underline"
                    >
                      Search <ExternalLink size={12} />
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
            {!items.length ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                  No AR items for this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}


