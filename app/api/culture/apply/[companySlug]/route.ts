import { fail, ok } from "@/lib/http";
import { getApplyContext } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ companySlug: string }> },
) {
  try {
    const { companySlug } = await params;
    const ctx = await getApplyContext(companySlug);
    return ok(ctx);
  } catch (error) {
    return fail(error);
  }
}