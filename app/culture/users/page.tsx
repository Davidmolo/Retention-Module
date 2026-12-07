import { CulturePortalUsersPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CulturePortalUsersPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.portalUsersTitle}
        subtitle={text.culture.portalUsersSubtitle}
      />
      <CulturePortalUsersPanel />
    </>
  );
}