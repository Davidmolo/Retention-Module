import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { regenerateNarrativeForSession } from "@/lib/culture/wordSummary/narrativeStore";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    await regenerateNarrativeForSession(id);
    return ok({ started: true });
  } catch (error) {
    return fail(error);
  }
}