import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { listCultureCompanies } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireCultureUser();
    const items = await listCultureCompanies();
    return ok({ items });
  } catch (error) {
    return fail(error);
  }
}