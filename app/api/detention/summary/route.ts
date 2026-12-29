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
} from "@/lib/detention/summary";
import { parseFilters } from "@/lib/detention/summaryFilters";
import { DETENTION_STATUSES } from "@/lib/detention/types";

export const dynamic = "force-dynamic";

export { parseFilters } from "@/lib/detention/summaryFilters";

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
