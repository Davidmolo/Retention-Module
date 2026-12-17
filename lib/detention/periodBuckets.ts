/** Same calendar month/week buckets as detention summary SQL (EMAIL_DAY in APP_TIMEZONE). */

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

export function itemInSummaryMonth(
  item: DetentionComplianceItem,
  monthKey: string
): boolean {
  return detentionPeriodMonthKey(item.emailDate) === monthKey;
}