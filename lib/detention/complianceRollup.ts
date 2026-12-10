import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import type { DetentionComplianceItem } from "@/lib/detention/types";
import { weekRange } from "@/lib/week";

export type ComplianceRollup = {
  answered: number;
  notAnswered: number;
  rate: number;
  fine: number;
  manual: number;
  na: number;
};

export function emailDayYmd(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export function emailMonthKey(iso: string | null | undefined): string {
  const day = emailDayYmd(iso);
  return day ? day.slice(0, 7) : "";
}

export function inWeekKey(
  iso: string | null | undefined,
  weekKey: string
): boolean {
  const m = weekKey.match(/^(\d+)-W(\d+)$/);
  if (!m) return false;
  const day = emailDayYmd(iso);
  if (!day) return false;
  const { start, end } = weekRange(Number(m[1]), Number(m[2]));
  return day >= start && day <= end;
}

export function scoreComplianceItems(
  items: DetentionComplianceItem[],
  match: (item: DetentionComplianceItem) => boolean
): ComplianceRollup {
  let answered = 0;
  let notAnswered = 0;
  let manual = 0;
  let na = 0;
  for (const item of items) {
    if (!match(item)) continue;
    if (item.source === "manual") {
      manual += 1;
      continue;
    }
    const mark = String(item.dispatcherCompliance || "n/a").toLowerCase();
    if (mark === "n/a") na += 1;
    if (mark === "missed") notAnswered += 1;
    else if (mark === "ok" || mark === "pending" || mark === "no_follow_up") {
      answered += 1;
    }
  }
  const base = answered + notAnswered;
  return {
    answered,
    notAnswered,
    rate: base ? Math.round((answered / base) * 1000) / 10 : 0,
    fine: notAnswered * DISPATCHER_UNANSWERED_FINE,
    manual,
    na,
  };
}

export function rollupAllGroups(
  groups: { items: DetentionComplianceItem[] }[],
  match: (item: DetentionComplianceItem) => boolean
): ComplianceRollup {
  let rollup: ComplianceRollup = {
    answered: 0,
    notAnswered: 0,
    rate: 0,
    fine: 0,
    manual: 0,
    na: 0,
  };
  for (const g of groups) {
    const part = scoreComplianceItems(g.items, match);
    rollup = {
      answered: rollup.answered + part.answered,
      notAnswered: rollup.notAnswered + part.notAnswered,
      fine: rollup.fine + part.fine,
      manual: rollup.manual + part.manual,
      na: rollup.na + part.na,
      rate: 0,
    };
  }
  const base = rollup.answered + rollup.notAnswered;
  rollup.rate = base ? Math.round((rollup.answered / base) * 1000) / 10 : 0;
  return rollup;
}