/** Century / GP load format (same as automatic detention emails). */
export const CENTURY_GP_LOAD_RE = /^\d{4}-\d{5}$/;

export function normalizeGpLoadKey(raw: string): string {
  return raw.trim().replace(/^#/, "").replace(/\s+/g, "");
}

export function isCenturyGpLoadNumber(raw: string): boolean {
  return CENTURY_GP_LOAD_RE.test(normalizeGpLoadKey(raw));
}

export function parseOpenRoadLoadIdFromUrl(url: string): number | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    const m = u.pathname.match(/\/loads\/(\d+)/i);
    if (!m) return null;
    const id = Number(m[1]);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}