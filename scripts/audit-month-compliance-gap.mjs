/**
 * Compare monthly "approved" vs compliance answered+missed for one YYYY-MM.
 * Usage: node --import tsx scripts/audit-month-compliance-gap.mjs 2026-11
 */
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const ym = process.argv[2] || "2026-11";
const days = Number(process.env.AUDIT_DAYS || 365);

const {
  getDetentionMonthlySummary,
  getDetentionComplianceByDispatcher,
} = await import("../lib/detention/summary.ts");

function emailMonthKey(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

const filters = { days };

const months = await getDetentionMonthlySummary(18, filters);
const month = months.find((m) => m.key === ym);
const groups = await getDetentionComplianceByDispatcher(filters);

let answered = 0;
let notAnswered = 0;
let pending = 0;
const byMark = { ok: 0, missed: 0, pending: 0, no_follow_up: 0, n_a: 0, other: 0 };
const gapRows = [];

for (const group of groups) {
  for (const item of group.items) {
    const dayKey = emailMonthKey(item.emailDate);
    const sqlMonth = item.emailDate
      ? null
      : "(no email_date — use created_at in SQL month bucket only)";

    // approved bucket month: we'd need created_at — fetch via categorizing in loop below from all items
    const mark = String(item.dispatcherCompliance || "").toLowerCase();

    if (dayKey === ym) {
      if (mark === "missed") {
        notAnswered += 1;
        byMark.missed += 1;
      } else if (mark === "ok" || mark === "pending" || mark === "no_follow_up") {
        answered += 1;
        if (mark === "ok") byMark.ok += 1;
        else if (mark === "pending") byMark.pending += 1;
        else byMark.no_follow_up += 1;
      } else {
        byMark.n_a += 1;
        gapRows.push({
          kind: "email_month_match_na",
          id: item.id,
          dispatcher: item.dispatcher,
          status: item.status,
          compliance: item.dispatcherCompliance,
          emailDate: item.emailDate,
        });
      }
    } else if (dayKey === "" && mark !== "missed") {
      byMark.other += 1;
    }
  }
}

// Full SQL-style approved rows for this month (same as summary)
const { getPool } = await import("../lib/db.ts");
const pool = getPool();
const EMAIL_DAY = "DATE(COALESCE(email_date, created_at))";
const [rows] = await pool.query(
  `SELECT id, status, source, email_date, created_at,
          thread_id, thread_url, message_id, dispatcher, dispatcher_email,
          dispatcher_compliance, dispatcher_replied_at
     FROM detentions
    WHERE ${EMAIL_DAY} >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      AND DATE_FORMAT(${EMAIL_DAY}, '%Y-%m') = ?
      AND COALESCE(status, '') <> 'Denied'`,
  [days, ym]
);

const {
  resolveDispatcherComplianceWithin48h,
} = await import("../lib/detention/compliance.ts");

function hasThread(r) {
  return Boolean(
    String(r.thread_id || "").trim() ||
      String(r.thread_url || "").trim() ||
      String(r.message_id || "").trim()
  );
}

const inApproved = rows.length;
const categories = {
  scored_ok: 0,
  scored_missed: 0,
  scored_pending: 0,
  scored_no_follow_up: 0,
  na_manual_no_thread: 0,
  na_no_email_date: 0,
  na_email_date_other_month: 0,
  na_other: 0,
};

const detail = [];

for (const r of rows) {
  const emailDate = r.email_date ? new Date(r.email_date) : null;
  const repliedAt = r.dispatcher_replied_at
    ? new Date(r.dispatcher_replied_at)
    : null;
  const rowEmail = String(r.dispatcher_email || "").trim().toLowerCase();
  const hasDispatcherEmail = rowEmail.includes("@");
  const source = String(r.source || "");
  const hasDetentionEmail = source !== "manual" && hasThread(r);

  const compliance = resolveDispatcherComplianceWithin48h({
    status: String(r.status || ""),
    emailDate,
    repliedAt,
    stored: r.dispatcher_compliance ? String(r.dispatcher_compliance) : null,
    hasDispatcherEmail,
    hasDetentionEmail,
  });

  const monthFromEmail = emailMonthKey(emailDate ? emailDate.toISOString() : null);
  const scored =
    monthFromEmail === ym &&
    ["ok", "missed", "pending", "no_follow_up"].includes(compliance);

  if (scored) {
    if (compliance === "ok") categories.scored_ok += 1;
    else if (compliance === "missed") categories.scored_missed += 1;
    else if (compliance === "pending") categories.scored_pending += 1;
    else if (compliance === "no_follow_up") categories.scored_no_follow_up += 1;
  } else {
    let reason = "na_other";
    if (!emailDate) reason = "na_no_email_date";
    else if (monthFromEmail !== ym) reason = "na_email_date_other_month";
    else if (source === "manual" || !hasThread(r))
      reason = "na_manual_no_thread";
    else if (compliance === "n/a") reason = "na_other";
    categories[reason] = (categories[reason] || 0) + 1;
    detail.push({
      id: r.id,
      reason,
      compliance,
      source,
      status: r.status,
      email_date: r.email_date,
      created_at: r.created_at,
      hasThread: hasThread(r),
      dispatcher: r.dispatcher,
    });
  }
}

const scoredTotal =
  categories.scored_ok +
  categories.scored_missed +
  categories.scored_pending +
  categories.scored_no_follow_up;
const gap = inApproved - scoredTotal;
const naTotal =
  categories.na_manual_no_thread +
  categories.na_no_email_date +
  categories.na_email_date_other_month +
  categories.na_other;

console.log(JSON.stringify({
  ym,
  days,
  monthSummaryApproved: month?.approved ?? null,
  sqlApprovedNonDenied: inApproved,
  complianceFromApi: { answered, notAnswered, scored: answered + notAnswered },
  scoredFromSqlRecompute: scoredTotal,
  gapApprovedMinusScored: gap,
  naBreakdown: {
    na_manual_no_thread: categories.na_manual_no_thread,
    na_no_email_date: categories.na_no_email_date,
    na_email_date_other_month: categories.na_email_date_other_month,
    na_other: categories.na_other,
    naSum: naTotal,
  },
  scoredBreakdown: {
    ok: categories.scored_ok,
    missed: categories.scored_missed,
    pending: categories.scored_pending,
    no_follow_up: categories.scored_no_follow_up,
  },
  gapMatchesNaSum: gap === naTotal,
  unmatchedGap: gap - naTotal,
}, null, 2));

if (process.env.AUDIT_VERBOSE === "1") {
  console.log("\n--- gap detail ---\n");
  for (const d of detail) console.log(JSON.stringify(d));
}