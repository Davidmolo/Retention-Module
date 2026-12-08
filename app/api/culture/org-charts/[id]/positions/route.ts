import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { setOrgChartPositions } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const body = (await request.json()) as { positionIds?: string[] };
    const positionIds = Array.isArray(body.positionIds) ? body.positionIds : [];
    const chart = await setOrgChartPositions(id, positionIds);
    if (!chart) return fail(new Error("Not found"), 404);
    return ok(chart);
  } catch (error) {
    return fail(error);
  }
}