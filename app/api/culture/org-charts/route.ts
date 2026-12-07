import { fail, ok } from "@/lib/http";
import { requireCultureUser } from "@/lib/culture/access";
import { listOrgCharts, listSurveyPatternDistribution } from "@/lib/culture/store";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireCultureUser();
    const [items, surveyPatternDistribution] = await Promise.all([
      listOrgCharts(),
      listSurveyPatternDistribution(),
    ]);
    return ok({ items, surveyPatternDistribution });
  } catch (error) {
    return fail(error);
  }
}