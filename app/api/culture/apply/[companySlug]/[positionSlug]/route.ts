import { fail, ok } from "@/lib/http";
import { getApplyContext } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ companySlug: string; positionSlug: string }> },
) {
  try {
    const { companySlug, positionSlug } = await params;
    const ctx = await getApplyContext(companySlug, positionSlug);
    return ok(ctx);
  } catch (error) {
    return fail(error);
  }
}