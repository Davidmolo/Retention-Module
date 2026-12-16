import { fail, ok } from "@/lib/http";
import { getAuthUser } from "@/lib/auth";
import { canAccessModule, isAdminRole } from "@/lib/roles";
import {
  gpLoadForOpenRoadLoadId,
  parseOpenRoadLoadIdFromUrl,
} from "@/lib/detention/gpLoad";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      const err = new Error("Unauthorized");
      (err as Error & { status?: number }).status = 401;
      throw err;
    }
    if (
      !isAdminRole(user.role) &&
      !canAccessModule(user.modules, "detention")
    ) {
      const err = new Error("Forbidden");
      (err as Error & { status?: number }).status = 403;
      throw err;
    }

    const link = new URL(request.url).searchParams.get("link") || "";
    const loadId = parseOpenRoadLoadIdFromUrl(link);
    if (!loadId) {
      const err = new Error("Paste a valid OpenRoad load link first");
      (err as Error & { status?: number }).status = 400;
      throw err;
    }
    const gpLoad = await gpLoadForOpenRoadLoadId(loadId);
    return ok({ loadId, gpLoad });
  } catch (error) {
    return fail(error);
  }
}