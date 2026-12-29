import { fail, ok } from "@/lib/http";
import {
  getArComplianceGroup,
  getDetentionComplianceByDispatcher,
  getDetentionComplianceTrajectory,
} from "@/lib/detention/summary";
import { parseFilters } from "@/app/api/detention/summary/route";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const filters = parseFilters(searchParams);
    const [groups, ar, weeks] = await Promise.all([
      getDetentionComplianceByDispatcher(filters),
      getArComplianceGroup(),
      getDetentionComplianceTrajectory(12, filters),
    ]);
    return ok({ groups, ar, weeks });
  } catch (error) {
    return fail(error);
  }
}
