import { fail, ok } from "@/lib/http";
import { getInviteSurveyContext } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const ctx = await getInviteSurveyContext(token);
    return ok(ctx);
  } catch (error) {
    return fail(error);
  }
}