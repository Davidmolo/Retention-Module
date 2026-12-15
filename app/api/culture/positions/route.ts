import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import {
  createPosition,
  listPositions,
  listPositionsForCompanySlug,
} from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireCultureUser();
    const companySlug = new URL(request.url).searchParams.get("companySlug")?.trim();
    const items = companySlug
      ? await listPositionsForCompanySlug(companySlug)
      : await listPositions();
    return ok({ items });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireCultureUser();
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      status?: string;
      idealProfile?: unknown;
    };
    if (!body.title?.trim()) {
      return fail(new Error("Title required"), 400);
    }
    const position = await createPosition({
      title: body.title.trim(),
      description: body.description,
      status: body.status,
      idealProfile: body.idealProfile as never,
    });
    return ok(position);
  } catch (error) {
    return fail(error);
  }
}