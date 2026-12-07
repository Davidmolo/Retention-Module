import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getPortalUser } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const user = await getPortalUser(id);
    if (!user) return fail(new Error("Not found"), 404);
    return ok(user);
  } catch (error) {
    return fail(error);
  }
}