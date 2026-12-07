import { fail, ok } from "@/lib/http";
import { submitApplySession } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  {
    params,
  }: { params: Promise<{ companySlug: string; sessionId: string }> },
) {
  try {
    const { companySlug, sessionId } = await params;
    const body = (await request.json()) as {
      section1WordIds?: string[];
      section2WordIds?: string[];
    };
    const result = await submitApplySession(
      companySlug,
      sessionId,
      body.section1WordIds ?? [],
      body.section2WordIds ?? [],
    );
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}