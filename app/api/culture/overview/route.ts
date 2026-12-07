import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getCultureOverview } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireCultureUser();
    const data = await getCultureOverview();
    return ok(data);
  } catch (error) {
    return fail(error);
  }
}