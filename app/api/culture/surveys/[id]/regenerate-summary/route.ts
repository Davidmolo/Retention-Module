import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { regenerateNarrativeForSession } from "@/lib/culture/wordSummary/narrativeStore";

export const dynamic = "force-dynamic";

async function wantsForceFallback(request: Request): Promise<boolean> {
  const url = new URL(request.url);
  if (url.searchParams.get("forceFallback") === "1") return true;
  try {
    const body = (await request.json()) as { forceFallback?: boolean };
    return body?.forceFallback === true;
  } catch {
    return false;
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    await regenerateNarrativeForSession(id, { forceFallback: await wantsForceFallback(request) });
    return ok({ started: true });
  } catch (error) {
    return fail(error);
  }
}
