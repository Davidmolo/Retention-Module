import { complianceItemEmailDay } from "@/lib/detention/exportCompliance";
import type { DetentionSummaryFilters } from "@/lib/detention/summaryFilters";
import type { DetentionComplianceItem } from "@/lib/detention/types";

/** Same email-day priority as SQL appendEmailDayFilters (claim date column). */
export function complianceItemMatchesSummaryFilters(
  item: DetentionComplianceItem,
  filters: DetentionSummaryFilters
): boolean {
  const day = complianceItemEmailDay(item);
  if (!day) return false;

  const emailDate = filters.emailDate?.trim();
  if (emailDate) return day === emailDate;

  const emailMonth = filters.emailMonth?.trim();
  if (emailMonth) return day.slice(0, 7) === emailMonth;

  const emailYear = filters.emailYear?.trim();
  if (emailYear) return day.startsWith(`${emailYear}-`);

  const from = filters.emailFrom?.trim();
  const to = filters.emailTo?.trim();
  if (from && to) return day >= from && day <= to;

  return true;
}

export function filterComplianceItemsForSummary(
  items: DetentionComplianceItem[],
  filters: DetentionSummaryFilters
): DetentionComplianceItem[] {
  return items.filter((item) =>
    complianceItemMatchesSummaryFilters(item, filters)
  );
}