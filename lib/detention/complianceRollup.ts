import { DISPATCHER_UNANSWERED_FINE } from "@/lib/detention/compliance";
import { isManualDetentionSource } from "@/lib/detention/manualSource";
import {
  detentionInWeekKey,
  detentionPeriodDayYmd,
  detentionPeriodMonthKey,
} from "@/lib/detention/periodBuckets";
import type { DetentionComplianceItem } from "@/lib/detention/types";

export type ComplianceRollup = {
  answered: number;
  notAnswered: number;
  rate: number;
  fine: number;
  manual: number;
  na: number;
  /** answered + notAnswered + na — should equal approved − manual for that period. */
  emailScored: number;
};

/** @deprecated use detentionPeriodDayYmd */
export function emailDayYmd(iso: string | null | undefined): string {
  return detentionPeriodDayYmd(iso);
}

/** @deprecated use detentionPeriodMonthKey */
export function emailMonthKey(iso: string | null | undefined): string {
  return detentionPeriodMonthKey(iso);
}

/** @deprecated use detentionInWeekKey */
export function inWeekKey(
  iso: string | null | undefined,
  weekKey: string
): boolean {
  return detentionInWeekKey(iso, weekKey);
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
    if (isManualDetentionSource(item.source)) {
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
  const emailScored = answered + notAnswered + na;
  return {
    answered,
    notAnswered,
    rate: base ? Math.round((answered / base) * 1000) / 10 : 0,
    fine: notAnswered * DISPATCHER_UNANSWERED_FINE,
    manual,
    na,
    emailScored,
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
    emailScored: 0,
  };
  for (const g of groups) {
    const part = scoreComplianceItems(g.items, match);
    rollup = {
      answered: rollup.answered + part.answered,
      notAnswered: rollup.notAnswered + part.notAnswered,
      fine: rollup.fine + part.fine,
      manual: rollup.manual + part.manual,
      na: rollup.na + part.na,
      emailScored: rollup.emailScored + part.emailScored,
      rate: 0,
    };
  }
  const base = rollup.answered + rollup.notAnswered;
  rollup.rate = base ? Math.round((rollup.answered / base) * 1000) / 10 : 0;
  return rollup;
}