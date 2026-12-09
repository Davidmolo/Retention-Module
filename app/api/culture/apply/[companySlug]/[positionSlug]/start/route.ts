import { fail, ok } from "@/lib/http";
import { startApplySession } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ companySlug: string; positionSlug: string }> },
) {
  try {
    const { companySlug, positionSlug } = await params;
    const body = (await request.json()) as Record<string, unknown>;
    const result = await startApplySession(
      companySlug,
      {
        firstName: String(body.firstName ?? ""),
        lastName: String(body.lastName ?? ""),
        email: String(body.email ?? ""),
        phone: body.phone as string | undefined,
        birthMonth: body.birthMonth as number | undefined,
        birthDay: body.birthDay as number | undefined,
        jobTitle: body.jobTitle as string | undefined,
        positionIds: body.positionIds as string[] | undefined,
      },
      positionSlug,
    );
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}