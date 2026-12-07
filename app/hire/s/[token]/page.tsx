import { InviteCultureSurvey } from "@/components/culture/CultureWordSurvey";

export default async function HireInviteSurveyPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <InviteCultureSurvey token={token} />;
}