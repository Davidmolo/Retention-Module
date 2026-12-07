import { ApplyCultureSurvey } from "@/components/culture/CultureWordSurvey";

export default async function GeneralCultureSurveyPage({
  params,
}: {
  params: Promise<{ companySlug: string }>;
}) {
  const { companySlug } = await params;
  return (
    <ApplyCultureSurvey companySlug={companySlug} mode="general" />
  );
}