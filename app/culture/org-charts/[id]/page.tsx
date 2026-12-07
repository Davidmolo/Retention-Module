import { CultureOrgChartDetailPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default async function CultureOrgChartDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <CulturePageHeader title={text.culture.orgChartDetailTitle} />
      <CultureOrgChartDetailPanel id={id} />
    </>
  );
}