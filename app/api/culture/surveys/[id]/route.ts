import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getSurvey } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const survey = await getSurvey(id);
    if (!survey) return fail(new Error("Not found"), 404);
    return ok(survey);
  } catch (error) {
    return fail(error);
  }
}