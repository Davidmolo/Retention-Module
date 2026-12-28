export function isManualDetentionSource(
  source: string | null | undefined
): boolean {
  return String(source || "").trim().toLowerCase() === "manual";
}