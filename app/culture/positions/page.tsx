import { CulturePositionsPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CulturePositionsPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.positionsTitle}
        subtitle={text.culture.positionsSubtitle}
      />
      <CulturePositionsPanel />
    </>
  );
}