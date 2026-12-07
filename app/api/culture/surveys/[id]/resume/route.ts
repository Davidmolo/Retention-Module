import { fail } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { getSurveyResumeKey } from "@/lib/culture/store";
import { readResumeFile, resumeContentType } from "@/lib/culture/resumeStorage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const row = await getSurveyResumeKey(id);
    if (!row) return fail(new Error("Resume not found"), 404);
    const buf = await readResumeFile(row.resumeFileKey);
    const type = resumeContentType(row.resumeFileKey);
    const inline = type === "application/pdf";
    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": type,
        "Content-Disposition": inline
          ? `inline; filename="${row.resumeFileKey}"`
          : `attachment; filename="${row.resumeFileKey}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return fail(error);
  }
}