import { fail } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { buildSurveyPdfForSession } from "@/lib/culture/surveyReport";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireCultureUser();
    const { id } = await params;
    const pdf = await buildSurveyPdfForSession(id);
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="culture-survey-${id}.pdf"`,
      },
    });
  } catch (error) {
    return fail(error);
  }
}