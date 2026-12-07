import { CultureInvitationsPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CultureInvitationsPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.invitationsTitle}
        subtitle={text.culture.invitationsSubtitle}
      />
      <CultureInvitationsPanel />
    </>
  );
}