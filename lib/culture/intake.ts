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

export function formatBirthLabel(month: number | null, day: number | null): string | null {
  if (month == null && day == null) return null;
  if (month != null && day != null) {
    return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}`;
  }
  if (month != null) return `Month ${month}`;
  return `Day ${day}`;
}