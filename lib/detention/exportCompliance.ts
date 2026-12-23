import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import { emailDayYmd, scoreComplianceItems } from "@/lib/detention/complianceRollup";
import type {
  DetentionComplianceGroup,
  DetentionComplianceItem,
} from "@/lib/detention/types";
import { gmailSearchUrl } from "@/lib/detention/gmailLinks";

export type ComplianceExportRange = {
  from?: string;
  to?: string;
};

function csvCell(cell: unknown): string {
  return `"${String(cell ?? "").replace(/"/g, '""')}"`;
}

function csvRows(rows: string[][]): string {
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function triggerCsvDownload(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportFilenameSuffix(range: ComplianceExportRange): string {
  if (range.from && range.to) return `${range.from}_to_${range.to}`;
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

function itemEmailDay(item: DetentionComplianceItem): string | null {
  const day = String(item.periodDayYmd || "").trim();
  if (day) return day;
  return emailDayYmd(item.emailDate) || null;
}

function filterItemsForExport(
  items: DetentionComplianceItem[],
  range: ComplianceExportRange
): DetentionComplianceItem[] {
  return items.filter((item) => inExportRange(itemEmailDay(item), range));
}

function rangeLabel(range: ComplianceExportRange): string {
  if (range.from && range.to) return `${range.from} to ${range.to}`;
  if (range.from) return `from ${range.from}`;
  if (range.to) return `through ${range.to}`;
  return "current summary filters";
}

const DETAIL_HEADER = [
  "Email date",
  "Customer",
  "Load",
  "Driver",
  "Amount",
  "Compliance within 48h",
  "Fine",
  "What the fine is for",
  "Thread",
] as const;

function complianceDetailRows(items: DetentionComplianceItem[]): string[][] {
  return items.map((item) => {
    const missed = item.dispatcherCompliance === "missed";
    return [
      itemEmailDay(item) || "",
      item.customer || "",
      item.loadNumber || item.shipmentNumber || "",
      item.driverName || "",
      item.amount == null ? "" : String(item.amount),
      String(item.dispatcherCompliance || ""),
      missed ? String(DISPATCHER_UNANSWERED_FINE) : "",
      missed ? "Dispatcher did not reply within 48 hours" : "",
      threadUrl(item),
    ];
  });
}

export function downloadOneDispatcherComplianceCsv(
  dispatcher: string,
  items: DetentionComplianceItem[],
  range: ComplianceExportRange = {}
) {
  const filtered = filterItemsForExport(items, range);
  const scored = scoreComplianceItems(filtered, () => true);
  const missed = filtered.filter((i) => i.dispatcherCompliance === "missed");

  const lines: string[][] = [
    [`Dispatcher detention compliance — ${dispatcher}`],
    [`Date window: ${rangeLabel(range)}`],
    [
      `Answered: ${scored.answered}`,
      `Not answered: ${scored.notAnswered}`,
      `Compliance: ${scored.rate}%`,
      `Total fines: $${scored.fine}`,
    ],
    [],
    ["Fines (loads with no reply within 48h)"],
    [...DETAIL_HEADER],
    ...complianceDetailRows(missed),
    [],
    ["All detention emails in this report"],
    [...DETAIL_HEADER],
    ...complianceDetailRows(filtered),
  ];

  const suffix = exportFilenameSuffix(range);
  const csv = csvRows(lines);
  triggerCsvDownload(
    `dispatcher-compliance-${safeDispatcherFilePart(dispatcher)}-${suffix}.csv`,
    csv
  );
}

function inExportRange(iso: string | null, range: ComplianceExportRange): boolean {
  const day = emailDayYmd(iso);
  if (!day) return false;
  if (range.from && day < range.from) return false;
  if (range.to && day > range.to) return false;
  return true;
}

export function downloadDispatcherComplianceCsv(
  groups: DetentionComplianceGroup[],
  range: ComplianceExportRange
) {
  const lines: string[][] = [
    [
      "Dispatcher",
      "Summary",
      "Email date",
      "Customer",
      "Load",
      "Driver",
      "Amount",
      "Compliance",
      "Fine",
      "Thread",
    ],
  ];

  for (const group of groups) {
    const items = group.items.filter((item) =>
      inExportRange(itemEmailDay(item), range)
    );
    const scored = scoreComplianceItems(items, () => true);
    lines.push([
      group.dispatcher,
      `Answered ${scored.answered}; Not answered ${scored.notAnswered}; Compliance ${scored.rate}%; Total fines $${scored.fine}`,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ]);
    for (const item of items) {
      if (item.dispatcherCompliance !== "missed") continue;
      lines.push([
        group.dispatcher,
        "",
        itemEmailDay(item) || "",
        item.customer || "",
        item.loadNumber || "",
        item.driverName || "",
        item.amount == null ? "" : String(item.amount),
        String(item.dispatcherCompliance || ""),
        String(DISPATCHER_UNANSWERED_FINE),
        item.threadUrl ||
          gmailSearchUrl({
            loadNumber: item.loadNumber,
            shipmentNumber: item.shipmentNumber,
          }) ||
          "",
      ]);
    }
    lines.push([]);
  }

  const suffix = exportFilenameSuffix(range);
  triggerCsvDownload(`dispatcher-compliance-${suffix}.csv`, csvRows(lines));
}