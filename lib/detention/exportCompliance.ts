import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import { filterComplianceItemsForSummary } from "@/lib/detention/complianceSummaryFilter";
import { emailDayYmd, scoreComplianceItems } from "@/lib/detention/complianceRollup";
import type { DetentionSummaryFilters } from "@/lib/detention/summaryFilters";
import type {
  DetentionComplianceGroup,
  DetentionComplianceItem,
} from "@/lib/detention/types";
import { gmailSearchUrl } from "@/lib/detention/gmailLinks";

export type ComplianceExportRange = {
  from?: string;
  to?: string;
  /** When summary uses year/month filter without custom From/To. */
  emailMonth?: string;
};

function csvCell(cell: unknown): string {
  return `"${String(cell ?? "").replace(/"/g, '""')}"`;
}

function csvRows(rows: string[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function triggerCsvDownload(filename: string, csv: string) {
  const body = `\uFEFF${csv}`;
  const url = URL.createObjectURL(
    new Blob([body], { type: "text/csv;charset=utf-8" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportFilenameSuffix(range: ComplianceExportRange): string {
  if (range.from && range.to) return `${range.from}_to_${range.to}`;
  if (range.emailMonth) return range.emailMonth;
  if (range.from) return `from_${range.from}`;
  if (range.to) return `through_${range.to}`;
  return "filtered";
}

function safeDispatcherFilePart(name: string): string {
  const part = name.trim().replace(/[^\w.-]+/g, "_").replace(/_+/g, "_");
  return part.slice(0, 48) || "dispatcher";
}

function threadUrl(item: DetentionComplianceItem): string {
  return (
    item.threadUrl ||
    gmailSearchUrl({
      loadNumber: item.loadNumber,
      shipmentNumber: item.shipmentNumber,
    }) ||
    ""
  );
}

/** Same claim date as detention summary SQL (periodDayYmd from API). */
export function complianceItemEmailDay(
  item: DetentionComplianceItem
): string {
  const day = String(item.periodDayYmd || "").trim().slice(0, 10);
  if (day) return day;
  return emailDayYmd(item.emailDate) || "";
}

function monthLabel(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return ym;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function rangeLabel(range: ComplianceExportRange): string {
  if (range.from && range.to) return `${range.from} to ${range.to}`;
  if (range.emailMonth) return monthLabel(range.emailMonth);
  if (range.from) return `from ${range.from}`;
  if (range.to) return `through ${range.to}`;
  return "current summary filters";
}

const MISSED_HEADER = [
  "Email date",
  "Customer",
  "Load",
  "Driver",
  "Amount",
  "Not answered",
  "Fine",
  "Reason",
  "Gmail thread",
] as const;

function missedDetailRows(items: DetentionComplianceItem[]): string[][] {
  const missed = items
    .filter((item) => item.dispatcherCompliance === "missed")
    .sort((a, b) =>
      complianceItemEmailDay(b).localeCompare(complianceItemEmailDay(a))
    );
  return missed.map((item) => [
    complianceItemEmailDay(item),
    item.customer || "",
    item.loadNumber || item.shipmentNumber || "",
    item.driverName || "",
    item.amount == null ? "" : String(item.amount),
    "Yes",
    String(DISPATCHER_UNANSWERED_FINE),
    "Dispatcher did not reply within 48 hours",
    threadUrl(item),
  ]);
}

function scopeItems(
  items: DetentionComplianceItem[],
  filters?: DetentionSummaryFilters
): DetentionComplianceItem[] {
  if (!filters) return items;
  return filterComplianceItemsForSummary(items, filters);
}

/** Same filters + items as detention summary (by dispatcher table). */
export function downloadOneDispatcherComplianceCsv(
  dispatcher: string,
  items: DetentionComplianceItem[],
  range: ComplianceExportRange = {},
  filters?: DetentionSummaryFilters
) {
  const scoped = scopeItems(items, filters);
  const scored = scoreComplianceItems(scoped, () => true);
  const missedCount = scored.notAnswered;
  const totalFine = scored.fine;

  const lines: string[][] = [
    ["XXII Detention — Dispatcher compliance (accounting)"],
    [],
    ["Field", "Value"],
    ["Dispatcher", dispatcher],
    ["Date window", rangeLabel(range)],
    ["Not answered", String(missedCount)],
    ["Fine per load", `$${DISPATCHER_UNANSWERED_FINE}`],
    ["Total fines", `$${totalFine}`],
    [],
    ["Not answered loads (no dispatcher reply within 48h)"],
    [...MISSED_HEADER],
    ...missedDetailRows(scoped),
  ];

  if (missedCount === 0) {
    lines.push(["No unpaid fines in this window."]);
  }

  const suffix = exportFilenameSuffix(range);
  triggerCsvDownload(
    `dispatcher-compliance-${safeDispatcherFilePart(dispatcher)}-${suffix}.csv`,
    csvRows(lines)
  );
}

function inExportRange(
  item: DetentionComplianceItem,
  range: ComplianceExportRange
): boolean {
  if (!range.from && !range.to) return true;
  const day = complianceItemEmailDay(item);
  if (!day) return true;
  if (range.from && day < range.from) return false;
  if (range.to && day > range.to) return false;
  return true;
}

export function downloadDispatcherComplianceCsv(
  groups: DetentionComplianceGroup[],
  range: ComplianceExportRange,
  filters?: DetentionSummaryFilters
) {
  const lines: string[][] = [
    ["XXII Detention — Dispatcher compliance (accounting)"],
    ["Date window", rangeLabel(range)],
    [],
    [
      "Dispatcher",
      "Not answered",
      "Total fines",
      "Email date",
      "Customer",
      "Load",
      "Driver",
      "Amount",
      "Fine",
      "Gmail thread",
    ],
  ];

  for (const group of groups) {
    const items = scopeItems(group.items, filters).filter((item) =>
      inExportRange(item, range)
    );
    const scored = scoreComplianceItems(items, () => true);
    const missed = items
      .filter((item) => item.dispatcherCompliance === "missed")
      .sort((a, b) =>
        complianceItemEmailDay(b).localeCompare(complianceItemEmailDay(a))
      );
    if (!missed.length) {
      lines.push([
        group.dispatcher,
        "0",
        "$0",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
      ]);
      continue;
    }
    missed.forEach((item, index) => {
      lines.push([
        group.dispatcher,
        index === 0 ? String(scored.notAnswered) : "",
        index === 0 ? `$${scored.fine}` : "",
        complianceItemEmailDay(item),
        item.customer || "",
        item.loadNumber || item.shipmentNumber || "",
        item.driverName || "",
        item.amount == null ? "" : String(item.amount),
        String(DISPATCHER_UNANSWERED_FINE),
        threadUrl(item),
      ]);
    });
  }

  const suffix = exportFilenameSuffix(range);
  triggerCsvDownload(`dispatcher-compliance-${suffix}.csv`, csvRows(lines));
}