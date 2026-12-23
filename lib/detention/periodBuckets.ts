/** Month/week buckets — compliance items carry periodMonthKey/periodDayYmd from summary SQL. */

import { toAppCalendarDate } from "@/lib/dates";
import type { DetentionComplianceItem } from "@/lib/detention/types";
import { weekOf } from "@/lib/week";

export function detentionPeriodDayYmd(iso: string | null | undefined): string {
  return toAppCalendarDate(iso) || "";
}

export function detentionPeriodMonthKey(iso: string | null | undefined): string {
  const day = detentionPeriodDayYmd(iso);
  return day ? day.slice(0, 7) : "";
}

export function detentionInWeekKey(
  iso: string | null | undefined,
  weekKey: string
): boolean {
  const m = weekKey.match(/^(\d+)-W(\d+)$/);
  if (!m) return false;
  const day = detentionPeriodDayYmd(iso);
  if (!day) return false;
  const d = new Date(`${day}T12:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  const w = weekOf(d);
  return `${w.year}-W${w.week}` === weekKey;
}

/** Not denied minus hand-entered — denominator for answered / not answered / N/A. */
export function detentionEmailPoolCount(approved: number, manual: number): number {
  return Math.max(0, approved - manual);
}

export function complianceMatchesEmailPool(
  scored: { answered: number; notAnswered: number; na: number },
  approved: number,
  manual: number
): boolean {
  const pool = detentionEmailPoolCount(approved, manual);
  return scored.answered + scored.notAnswered + scored.na === pool;
}

export function complianceItemMonthKey(
  item: DetentionComplianceItem
): string {
  const key = String(item.periodMonthKey || "").trim();
  if (key) return key;
  return detentionPeriodMonthKey(item.emailDate);
}

export function complianceItemInWeekKey(
  item: DetentionComplianceItem,
  weekKey: string
): boolean {
  const day = String(item.periodDayYmd || "").trim();
  if (day) return detentionInWeekKey(`${day}T12:00:00`, weekKey);
  return detentionInWeekKey(item.emailDate, weekKey);
}

export function itemInSummaryMonth(
  item: DetentionComplianceItem,
  monthKey: string
): boolean {
  return complianceItemMonthKey(item) === monthKey;
}