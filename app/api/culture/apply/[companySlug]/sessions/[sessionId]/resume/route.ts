import { fail, ok } from "@/lib/http";
import { getCompanyBySlug, saveSessionResume } from "@/lib/culture/store";
import { saveResumeFile } from "@/lib/culture/resumeStorage";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ companySlug: string; sessionId: string }> },
) {
  try {
    const { companySlug, sessionId } = await params;
    const company = await getCompanyBySlug(companySlug);
    if (!company) return fail(new Error("Company not found"), 404);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return fail(new Error("No file uploaded"), 400);
    const key = await saveResumeFile(file);
    const result = await saveSessionResume(sessionId, key, { companyId: company.id });
    return ok(result);
  } catch (error) {
    return fail(error);
  }
}