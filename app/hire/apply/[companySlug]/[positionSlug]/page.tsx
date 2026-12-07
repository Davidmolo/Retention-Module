import { ApplyCultureSurvey } from "@/components/culture/CultureWordSurvey";

export default async function HireApplyPositionPage({
  params,
}: {
  params: Promise<{ companySlug: string; positionSlug: string }>;
}) {
  const { companySlug, positionSlug } = await params;
  return (
    <ApplyCultureSurvey
      companySlug={companySlug}
      positionSlug={positionSlug}
    />
  );
}