function isYmd(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

function isYm(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}$/.test(value));
}

function isYear(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}$/.test(value));
}

const FILTER_YEAR_START = 2020;

export function detentionFilterYears(): string[] {
  const end = new Date().getFullYear();
  const years: string[] = [];
  for (let y = end; y >= FILTER_YEAR_START; y--) years.push(String(y));
  return years;
}

export const DETENTION_FILTER_MONTHS: { value: string; label: string }[] = [
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

/** Inclusive Jan 1 through Dec 31 or today when filtering the current year. */
export function detentionCalendarYearRange(year: string): {
  from: string;
  to: string;
} {
  const y = Number(year);
  const from = `${year}-01-01`;
  const end = new Date(y, 11, 31);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cap = end > today ? today : end;
  const m = String(cap.getMonth() + 1).padStart(2, "0");
  const d = String(cap.getDate()).padStart(2, "0");
  return { from, to: `${year}-${m}-${d}` };
}

export type EmailDayFilterOpts = {
  emailDate?: string;
  emailMonth?: string;
  emailYear?: string;
  emailFrom?: string;
  emailTo?: string;
  days?: number;
};

export function detentionRangeYear(from: string, to: string): string {
  if (!isYmd(from) || !isYmd(to)) return "";
  const y = from.slice(0, 4);
  const { from: yFrom, to: yTo } = detentionCalendarYearRange(y);
  return from === yFrom && to === yTo ? y : "";
}

export function appendDetentionEmailSearchParams(
  sp: URLSearchParams,
  opts: {
    emailDate?: string;
    emailYear?: string;
    emailMonthPart?: string;
    emailFrom?: string;
    emailTo?: string;
  }
): void {
  if (isYmd(opts.emailDate)) {
    sp.set("emailDate", opts.emailDate);
    return;
  }
  if (isYear(opts.emailYear) && opts.emailMonthPart) {
    sp.set("emailMonth", `${opts.emailYear}-${opts.emailMonthPart}`);
    return;
  }
  if (isYear(opts.emailYear)) {
    sp.set("emailYear", opts.emailYear);
    return;
  }
  if (isYmd(opts.emailFrom) && isYmd(opts.emailTo)) {
    sp.set("emailFrom", opts.emailFrom);
    sp.set("emailTo", opts.emailTo);
  }
}

/** Mutates conds/params. One window: exact day, month, range, or rolling days. */
export function appendEmailDayFilters(
  conds: string[],
  params: unknown[],
  opts: EmailDayFilterOpts,
  emailDayExpr: string
): void {
  if (isYmd(opts.emailDate)) {
    conds.push(`${emailDayExpr} = ?`);
    params.push(opts.emailDate);
    return;
  }
  if (isYm(opts.emailMonth)) {
    conds.push(`DATE_FORMAT(${emailDayExpr}, '%Y-%m') = ?`);
    params.push(opts.emailMonth);
    return;
  }
  if (isYear(opts.emailYear)) {
    conds.push(`YEAR(${emailDayExpr}) = ?`);
    params.push(Number(opts.emailYear));
    return;
  }
  if (isYmd(opts.emailFrom) && isYmd(opts.emailTo)) {
    conds.push(`${emailDayExpr} BETWEEN ? AND ?`);
    params.push(opts.emailFrom, opts.emailTo);
    return;
  }
  const days = Number(opts.days);
  if (Number.isFinite(days) && days > 0) {
    conds.push(`${emailDayExpr} >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`);
    params.push(Math.floor(days));
  }
}