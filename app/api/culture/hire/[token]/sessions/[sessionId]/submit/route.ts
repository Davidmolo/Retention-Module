import { fail, ok } from "@/lib/http";
import { submitInviteSession } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  {
    params,
  }: { params: Promise<{ token: string; sessionId: string }> },
) {
  try {
    const { token, sessionId } = await params;
    const body = (await request.json()) as {
      section1WordIds?: string[];
      section2WordIds?: string[];
    };
    const result = await submitInviteSession(
      token,
      sessionId,
      body.section1WordIds ?? [],
      body.section2WordIds ?? [],
    );
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}