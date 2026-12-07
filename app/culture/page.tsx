import { CultureOverviewPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CultureOverviewPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.overviewTitle}
        subtitle={text.culture.overviewSubtitle}
      />
      <CultureOverviewPanel />
    </>
  );
}