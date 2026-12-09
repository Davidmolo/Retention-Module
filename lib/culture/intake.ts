export type CultureSessionIntake = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  birthMonth?: number | null;
  birthDay?: number | null;
  jobTitle?: string | null;
  positionIds?: string[];
};

export function normalizeIntake(raw: CultureSessionIntake): {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  birthMonth: number | null;
  birthDay: number | null;
  jobTitle: string | null;
  positionIds?: string[];
} {
  const phone = String(raw.phone ?? "").trim() || null;
  const jobTitle = String(raw.jobTitle ?? "").trim() || null;
  let birthMonth: number | null =
    raw.birthMonth == null ? null : Number(raw.birthMonth);
  let birthDay: number | null =
    raw.birthDay == null ? null : Number(raw.birthDay);
  if (
    birthMonth != null &&
    (!Number.isInteger(birthMonth) || birthMonth < 1 || birthMonth > 12)
  ) {
    birthMonth = null;
  }
  if (
    birthDay != null &&
    (!Number.isInteger(birthDay) || birthDay < 1 || birthDay > 31)
  ) {
    birthDay = null;
  }
  return {
    firstName: String(raw.firstName ?? "").trim(),
    lastName: String(raw.lastName ?? "").trim(),
    email: String(raw.email ?? "").trim(),
    phone,
    birthMonth,
    birthDay,
    jobTitle,
    positionIds: raw.positionIds,
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** CI intake: name, email, birth month/day required. Birth is stored only — not used in scoring today. */
export function assertRequiredIntake(
  intake: ReturnType<typeof normalizeIntake>,
): void {
  if (!intake.firstName) {
    throw Object.assign(new Error("First name is required"), { status: 400 });
  }
  if (!intake.lastName) {
    throw Object.assign(new Error("Last name is required"), { status: 400 });
  }
  if (!intake.email || !EMAIL_RE.test(intake.email)) {
    throw Object.assign(new Error("A valid email is required"), { status: 400 });
  }
  if (intake.birthMonth == null) {
    throw Object.assign(new Error("Birth month is required"), { status: 400 });
  }
  if (intake.birthDay == null) {
    throw Object.assign(new Error("Birth day is required"), { status: 400 });
  }
}

export function formatBirthLabel(month: number | null, day: number | null): string | null {
  if (month == null && day == null) return null;
  if (month != null && day != null) {
    return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
  }
  if (month != null) return `Month ${month}`;
  return `Day ${day}`;
}