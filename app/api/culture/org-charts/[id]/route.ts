import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getOrgChartDetail } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const chart = await getOrgChartDetail(id);
    if (!chart) return fail(new Error("Not found"), 404);
    return ok(chart);
  } catch (error) {
    return fail(error);
  }
}