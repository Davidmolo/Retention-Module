import { publicAppUrl } from "@/lib/publicAppUrl";

export function cultureApplicantApplyUrl(companySlug: string, positionSlug?: string) {
  const base = publicAppUrl();
  return positionSlug
    ? `${base}/hire/apply/${companySlug}/${positionSlug}`
    : `${base}/hire/apply/${companySlug}`;
}

export function cultureGeneralSurveyUrl(companySlug: string) {
  return `${publicAppUrl()}/hire/survey/${companySlug}`;
}

export function cultureInviteSurveyUrl(token: string) {
  return `${publicAppUrl()}/hire/s/${token}`;
}