import { CultureSurveysPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default function CultureSurveysPage() {
  return (
    <>
      <CulturePageHeader
        title={text.culture.surveysTitle}
        subtitle={text.culture.surveysSubtitle}
      />
      <CultureSurveysPanel />
    </>
  );
}