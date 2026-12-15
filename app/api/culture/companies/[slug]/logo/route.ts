import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getCompanyBySlug, saveCultureCompanyLogo } from "@/lib/culture/store";
import { mapCultureBrand } from "@/lib/culture/brand";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    await requireCultureUser();
    const { slug } = await params;
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw Object.assign(new Error("Logo file is required."), { status: 400 });
    }
    const logoPath = await saveCultureCompanyLogo(slug, file);
    const row = await getCompanyBySlug(slug);
    if (!row) throw Object.assign(new Error("Company not found"), { status: 404 });
    return ok({ logoPath, brand: mapCultureBrand(row) });
  } catch (error) {
    return fail(error);
  }
}