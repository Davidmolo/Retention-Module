/** Canonical public site origin for links in email, APIs, and copy fields. */
const PRODUCTION_ORIGIN = "https://v2.goxxii.com";

export function publicAppUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    (process.env.NODE_ENV === "production"
      ? PRODUCTION_ORIGIN
      : "http://localhost:3000");
  return raw.replace(/\/$/, "");
}