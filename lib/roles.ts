export type UserRole = "super_admin" | "admin" | "staff";

export type AppModule =
  | "dashboard"
  | "gross-profit"
  | "retention"
  | "detention"
  | "driver-comms"
  | "culture-survey";

export const ALL_MODULES: AppModule[] = [
  "dashboard",
  "gross-profit",
  "retention",
  "detention",
  "driver-comms",
  "culture-survey",
];

/** Staff checkbox list (invite + manage permissions). Dashboard is always included. */
export const STAFF_SELECTABLE_MODULES: { id: AppModule; label: string }[] = [
  { id: "gross-profit", label: "Gross Profit" },
  { id: "retention", label: "Retention" },
  { id: "detention", label: "Detention" },
  { id: "driver-comms", label: "Driver Comms" },
  { id: "culture-survey", label: "Culture / Hiring" },
];

export const STAFF_MODULE_REQUIRED_MSG = "Select at least one module.";
export const ADMIN_ALL_MODULES_LABEL =
  "Gross Profit, Retention, Detention, Driver Comms, and Culture / Hiring";

const STAFF_SELECTABLE_IDS = new Set<AppModule>(
  STAFF_SELECTABLE_MODULES.map((m) => m.id)
);

export function defaultStaffFlowModules(): AppModule[] {
  return defaultModulesForRole("staff").filter((m) => m !== "dashboard");
}

/** Persisted module set from role + UI/API selection. */
export function resolveModulesForRole(
  role: UserRole,
  modules: unknown
): AppModule[] {
  if (roleHasFullModules(role)) return defaultModulesForRole(role);
  const raw = Array.isArray(modules) ? modules.map(String) : [];
  const flows = [
    ...new Set(
      raw.filter((m): m is AppModule => STAFF_SELECTABLE_IDS.has(m as AppModule))
    ),
  ];
  return ["dashboard", ...flows];
}

export function staffModuleSelectionError(
  role: UserRole,
  modules: AppModule[]
): string | null {
  if (roleHasFullModules(role)) return null;
  if (modules.some((m) => m !== "dashboard")) return null;
  return STAFF_MODULE_REQUIRED_MSG;
}

export function normalizeUserRole(raw: unknown): UserRole {
  const v = String(raw || "")
    .trim()
    .toLowerCase();
  if (v === "super_admin" || v === "superadmin" || v === "super-admin") {
    return "super_admin";
  }
  // Legacy DB value "retention" maps to staff.
  if (v === "staff" || v === "retention" || v === "retention_only") {
    return "staff";
  }
  return "admin";
}

export function isSuperAdminRole(
  role: UserRole | string | null | undefined
): boolean {
  return normalizeUserRole(role) === "super_admin";
}

/** Admin or Super Admin (full module set by default). */
export function isAdminRole(role: UserRole | string | null | undefined): boolean {
  const r = normalizeUserRole(role);
  return r === "admin" || r === "super_admin";
}

/** Default modules when modules_json is empty. */
export function defaultModulesForRole(role: UserRole): AppModule[] {
  if (role === "staff") return ["dashboard", "retention", "driver-comms"];
  // Admin + Super Admin always see every XXII flow.
  return [
    "dashboard",
    "gross-profit",
    "retention",
    "detention",
    "driver-comms",
    "culture-survey",
  ];
}

/** True when this role is expected to have full module access. */
export function roleHasFullModules(role: UserRole): boolean {
  return role === "admin" || role === "super_admin";
}

export function parseModulesJson(
  raw: string | null | undefined,
  role: UserRole
): AppModule[] {
  // Admin / Super Admin always get the full module set (including new modules).
  if (roleHasFullModules(role)) return defaultModulesForRole(role);
  if (!raw?.trim()) return defaultModulesForRole(role);
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultModulesForRole(role);
    const allowed = new Set<string>(ALL_MODULES);
    const mods = parsed
      .map((m) => String(m))
      .filter((m): m is AppModule => allowed.has(m));
    // Everyone always keeps dashboard as landing.
    if (!mods.includes("dashboard")) mods.unshift("dashboard");
    return mods.length ? mods : defaultModulesForRole(role);
  } catch {
    return defaultModulesForRole(role);
  }
}

export function homePathForRole(
  _role?: UserRole | string | null
): string {
  // Landing page for everyone.
  return "/dashboard";
}

export function canAccessModule(
  modules: AppModule[],
  module: AppModule
): boolean {
  return modules.includes(module);
}

/**
 * Path allowed for this user's module set.
 * Auth/logout/me always allowed.
 */
export function pathAllowedForModules(
  path: string,
  modules: AppModule[]
): boolean {
  if (path.startsWith("/api/auth")) return true;
  if (path.startsWith("/invite") || path.startsWith("/api/invites")) return true;
  if (
    path === "/detention/connect-ar-mailbox" ||
    path.startsWith("/api/detention/gmail/") ||
    path === "/api/detention/intake" ||
    path === "/api/detention/compliance/scan"
  ) {
    return true;
  }
  if (path === "/settings" || path.startsWith("/settings/")) return true;
  if (
    path.startsWith("/api/settings") ||
    path.startsWith("/api/account") ||
    path.startsWith("/api/feedback")
  ) {
    return true;
  }
  if (path.startsWith("/api/company-updates")) {
    return canAccessModule(modules, "dashboard");
  }

  if (path === "/dashboard" || path.startsWith("/dashboard")) {
    return canAccessModule(modules, "dashboard");
  }
  if (
    path.startsWith("/gross-profit") ||
    path.startsWith("/admin") ||
    path.startsWith("/api/gross-profit") ||
    path.startsWith("/api/running-balance") ||
    path.startsWith("/api/drivers") ||
    path.startsWith("/api/data") ||
    path.startsWith("/api/configurations") ||
    path.startsWith("/api/assignments") ||
    path.startsWith("/api/trips") ||
    path.startsWith("/api/trucks") ||
    path.startsWith("/api/tolls") ||
    path.startsWith("/api/sheets")
  ) {
    return canAccessModule(modules, "gross-profit");
  }
  if (path.startsWith("/retention") || path.startsWith("/api/retention")) {
    return canAccessModule(modules, "retention");
  }
  if (path.startsWith("/detention") || path.startsWith("/api/detention")) {
    return canAccessModule(modules, "detention");
  }
  if (
    path.startsWith("/driver-comms") ||
    path.startsWith("/api/driver-comms")
  ) {
    return canAccessModule(modules, "driver-comms");
  }
  if (
    path.startsWith("/hire") ||
    path.startsWith("/api/culture/hire") ||
    path.startsWith("/api/culture/apply")
  ) {
    return true;
  }
  if (path.startsWith("/culture") || path.startsWith("/api/culture")) {
    return canAccessModule(modules, "culture-survey");
  }
  return false;
}

/** @deprecated use pathAllowedForModules */
export function retentionOnlyAllowed(path: string): boolean {
  return pathAllowedForModules(path, ["dashboard", "retention"]);
}
