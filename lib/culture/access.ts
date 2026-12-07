import { getAuthUser, type AuthUser } from "@/lib/auth";
import { canAccessModule } from "@/lib/roles";

export class CultureHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireCultureUser(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) throw new CultureHttpError(401, "Unauthorized");
  if (!canAccessModule(user.modules, "culture-survey")) {
    throw new CultureHttpError(403, "Forbidden");
  }
  return user;
}