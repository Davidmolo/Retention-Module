import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { listPositionApplicants } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const applicants = await listPositionApplicants(id);
    return ok({ applicants });
  } catch (error) {
    return fail(error);
  }
}