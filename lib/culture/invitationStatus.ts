export type InvitationStatusTag = "New" | "Pending" | "Complete" | "Expired";

export function invitationStatusTag(raw: string): InvitationStatusTag {
  const s = raw.toLowerCase();
  if (s === "complete" || s === "completed") return "Complete";
  if (s === "expired") return "Expired";
  if (s === "opened" || s === "clicked") return "Pending";
  return "New";
}