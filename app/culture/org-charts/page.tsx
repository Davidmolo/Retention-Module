import { CultureOrgChartsPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CultureOrgChartsPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.orgChartsTitle}
        subtitle={text.culture.orgChartsSubtitle}
      />
      <CultureOrgChartsPanel />
    </>
  );
}