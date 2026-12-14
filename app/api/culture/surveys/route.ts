import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { listSurveys } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireCultureUser();
    const companyId =
      new URL(request.url).searchParams.get("companyId")?.trim() || null;
    const items = await listSurveys({ companyId });
    return ok({ items });
  } catch (error) {
    return fail(error);
  }
}