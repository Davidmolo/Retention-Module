import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import { emailDayYmd, scoreComplianceItems } from "@/lib/detention/complianceRollup";
import type { DetentionComplianceGroup } from "@/lib/detention/types";
import { gmailSearchUrl } from "@/lib/detention/gmailLinks";

export type ComplianceExportRange = {
  from?: string;
  to?: string;
};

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
      inExportRange(item.emailDate, range)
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
        emailDayYmd(item.emailDate),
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

  const csv = lines
    .map((row) =>
      row
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(",")
    )
    .join("\n");
  const suffix =
    range.from && range.to
      ? `${range.from}_to_${range.to}`
      : range.from || range.to || "all";
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `dispatcher-compliance-${suffix}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}