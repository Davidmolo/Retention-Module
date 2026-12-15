import type { RowDataPacket } from "mysql2";

export const SURVEY_LOGO_CACHE_VERSION = "4";

export function surveyLogoSrc(logoPath: string): string {
  if (logoPath.includes("?")) return logoPath;
  return `${logoPath}?v=${SURVEY_LOGO_CACHE_VERSION}`;
}

export type CultureBrand = {
  slug: string;
  name: string;
  legalName: string;
  logoPath: string;
};

export type CultureCompanyRow = RowDataPacket & {
  id: string;
  slug: string;
  name: string;
  legal_name: string | null;
  logo_path: string | null;
};

const BUNDLED_LOGO_SLUGS = new Set(["azfs", "ct-shop"]);

export function cultureLogoPath(
  raw: string | null | undefined,
  slug?: string,
): string {
  const s = slug?.trim();
  const path = raw?.trim();
  if (path?.startsWith("/hire/logos/")) return path;
  if (s && BUNDLED_LOGO_SLUGS.has(s)) return `/hire/logos/${s}.png`;
  if (s === "xxii") return "/logo.png";
  if (path?.startsWith("/api/culture/brand-logo/") && s && BUNDLED_LOGO_SLUGS.has(s)) {
    return `/hire/logos/${s}.png`;
  }
  if (path) return path.replace(/^\/culture\/logos\//, "/hire/logos/");
  return "/logo.png";
}

export function surveyLogoUsesDarkBackdrop(slug: string): boolean {
  return BUNDLED_LOGO_SLUGS.has(slug.trim());
}

export function mapCultureBrand(row: CultureCompanyRow): CultureBrand {
  const logoPath = cultureLogoPath(row.logo_path, row.slug);
  return {
    slug: row.slug,
    name: row.name,
    legalName: row.legal_name?.trim() || row.name,
    logoPath,
  };
}

export function publicConsentCopy(legalName: string) {
  const base = legalName.trim() || "Your employer";
  return {
    title: `${base} culture survey`,
    intro:
      "We are asking you to complete this culture survey so we can understand how your work-related behaviors may align with role needs and our company expectations. Results also help us with employee management and development.",
    bulletLead: "Please be aware that this survey:",
    bullets: [
      "Is a survey, not a test. There is no passing or failing.",
      'Has no "perfect" result.',
      "Measures work-related behaviors only.",
      "Does not measure intelligence.",
      "Does not measure how quickly someone learns.",
      "Does not determine race, gender, or religion.",
      "Does not determine your age.",
      "Does not determine your ambition.",
      "Does not measure anything clinical or abnormal.",
    ],
    timing:
      "Take your time, read the instructions, and complete the survey yourself. Once you begin, please finish in one sitting. Most people need about 8–10 minutes. If you do not have that time now, close this page and use your invite link again when you are ready. Thank you for your cooperation.",
    consentBefore: "I have read and consent to the",
    termsLink: "Terms and Conditions",
    termsTitle: "Terms and Conditions",
    termsParagraphs: [
      "As a condition of your participation in this survey and any of its products and services, you acknowledge and agree to be subject to the following Terms and Conditions.",
      "You are of legal adult age in your country of residence.",
      `You consent to ${base} sharing your data with the employer to whom you may be applying, who are active users and clients of ${base}.`,
      `You consent to ${base} using your data, stripped of any personal identifying information, as necessary to validate or improve their software.`,
      `You acknowledge that the direct contact for the controller of your information at this time is ${base}.`,
      "You acknowledge that reasonable identification methods and evidence may be required to ensure the identity of the individual submitting requests for access, rectification or erasure of personal data, restriction of processing as well as withdrawal of consent.",
    ],
    termsClose: "Close",
    nextPage: "Next Page",
    nextBusy: "Starting…",
  };
}