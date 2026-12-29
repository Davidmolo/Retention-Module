export type DetentionSummaryFilters = {
  /** Only claims with email/created date within the last N days (0 = all). */
  days?: number;
  status?: string;
  dispatcher?: string;
  customer?: string;
  /** paid = status Paid, unpaid = anything else. */
  paid?: "all" | "paid" | "unpaid";
  /** YYYY-MM-DD — match email received date. */
  emailDate?: string;
  /** YYYY-MM — calendar month of email/created date. */
  emailMonth?: string;
  /** YYYY — calendar year when month is not set. */
  emailYear?: string;
  /** Inclusive custom range (email/created date). */
  emailFrom?: string;
  emailTo?: string;
};

export function summaryFiltersInRequest(
  searchParams: URLSearchParams
): boolean {
  return [
    "days",
    "status",
    "dispatcher",
    "customer",
    "paid",
    "emailDate",
    "emailMonth",
    "emailYear",
    "emailFrom",
    "emailTo",
  ].some((key) => searchParams.has(key));
}

export function parseFilters(
  searchParams: URLSearchParams
): DetentionSummaryFilters {
  const daysRaw = searchParams.get("days");
  const days =
    daysRaw == null || daysRaw === ""
      ? 90
      : Math.max(0, Math.floor(Number(daysRaw)) || 0);
  const status = searchParams.get("status") || undefined;
  const dispatcher = searchParams.get("dispatcher") || undefined;
  const customer = searchParams.get("customer") || undefined;
  const paidRaw = searchParams.get("paid");
  const paid =
    paidRaw === "paid" || paidRaw === "unpaid" ? paidRaw : undefined;
  const emailDate = searchParams.get("emailDate") || undefined;
  const emailMonth = searchParams.get("emailMonth") || undefined;
  const emailYear = searchParams.get("emailYear") || undefined;
  const emailFrom = searchParams.get("emailFrom") || undefined;
  const emailTo = searchParams.get("emailTo") || undefined;
  return {
    days,
    status,
    dispatcher,
    customer,
    paid,
    emailDate,
    emailMonth,
    emailYear,
    emailFrom,
    emailTo,
  };
}