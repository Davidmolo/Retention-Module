import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { deletePosition, getPosition, updatePosition } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const position = await getPosition(id);
    if (!position) return fail(new Error("Not found"), 404);
    return ok(position);
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const existing = await getPosition(id);
    if (!existing) return fail(new Error("Not found"), 404);
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      status?: string;
      idealProfile?: unknown;
    };
    const position = await updatePosition(id, {
      title: body.title?.trim() || existing.title,
      description: body.description ?? existing.description,
      status: body.status ?? existing.status,
      idealProfile: (body.idealProfile as never) ?? existing.idealProfile,
    });
    return ok(position);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const removed = await deletePosition(id);
    if (!removed) return fail(new Error("Not found"), 404);
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}