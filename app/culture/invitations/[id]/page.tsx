import { CultureInvitationDetailPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default async function CultureInvitationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <CulturePageHeader title={text.culture.invitationDetailTitle} />
      <CultureInvitationDetailPanel id={id} />
    </>
  );
}