import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getInvitation } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const invitation = await getInvitation(id);
    if (!invitation) return fail(new Error("Not found"), 404);
    return ok(invitation);
  } catch (error) {
    return fail(error);
  }
}