import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { listPortalUsers } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireCultureUser();
    return ok({ items: await listPortalUsers() });
  } catch (error) {
    return fail(error);
  }
}