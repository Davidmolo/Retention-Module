import { fail, ok } from "@/lib/http";
import { startApplySession } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ companySlug: string }> },
) {
  try {
    const { companySlug } = await params;
    const body = (await request.json()) as {
      firstName?: string;
      lastName?: string;
      email?: string;
      positionIds?: string[];
    };
    const result = await startApplySession(companySlug, {
      firstName: body.firstName ?? "",
      lastName: body.lastName ?? "",
      email: body.email ?? "",
      positionIds: body.positionIds,
    });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}