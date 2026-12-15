import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { updateCultureCompanyBranding } from "@/lib/culture/store";
import { mapCultureBrand } from "@/lib/culture/brand";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    await requireCultureUser();
    const { slug } = await params;
    const body = (await request.json()) as { name?: string; legalName?: string };
    const row = await updateCultureCompanyBranding(slug, {
      name: body.name ?? "",
      legalName: body.legalName ?? "",
    });
    if (!row) throw Object.assign(new Error("Company not found"), { status: 404 });
    return ok({ brand: mapCultureBrand(row) });
  } catch (error) {
    return fail(error);
  }
}