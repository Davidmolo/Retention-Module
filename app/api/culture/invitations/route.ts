import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { createInvitation, listInvitations } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireCultureUser();
    const items = await listInvitations();
    return ok({ items });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCultureUser();
    const body = (await request.json()) as {
      category?: string;
      email?: string;
      positionId?: string;
      message?: string;
      companySlug?: string;
    };
    const result = await createInvitation({
      category: body.category ?? "applicant",
      email: body.email,
      positionId: body.positionId,
      message: body.message,
      companySlug: body.companySlug,
      createdByUserId: user.id,
    });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}