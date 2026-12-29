import { fail, ok } from "@/lib/http";
import {
  attachComplianceToPeriods,
  getDetentionComplianceByDispatcher,
  getDetentionCustomersBilled,
  getDetentionDispatcherSummary,
  getDetentionMonthlySummary,
  getDetentionWeeklySummary,
  listDetentionSummaryCustomers,
  listDetentionSummaryDispatchers,
  type DetentionSummaryFilters,
} from "@/lib/detention/summary";
import { DETENTION_STATUSES } from "@/lib/detention/types";

export const dynamic = "force-dynamic";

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

export function parseFilters(searchParams: URLSearchParams): DetentionSummaryFilters {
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = parseFilters(searchParams);
    const [weeksRaw, monthsRaw, groups, dispatchers, customers, dispatcherOptions, customerOptions] =
      await Promise.all([
      getDetentionWeeklySummary(26, filters),
      getDetentionMonthlySummary(18, filters),
      getDetentionComplianceByDispatcher(filters),
      getDetentionDispatcherSummary(filters),
      getDetentionCustomersBilled(filters),
      listDetentionSummaryDispatchers(),
      listDetentionSummaryCustomers(),
    ]);
    const items = groups.flatMap((g) => g.items);
    const weeks = attachComplianceToPeriods(weeksRaw, items, "week");
    const months = attachComplianceToPeriods(monthsRaw, items, "month");
    return ok({
      weeks,
      months,
      dispatchers,
      customers,
      complianceGroups: groups,
      filters,
      filterOptions: {
        statuses: [...DETENTION_STATUSES],
        dispatchers: dispatcherOptions,
        customers: customerOptions,
      },
    });
  } catch (error) {
    return fail(error);
  }
}
