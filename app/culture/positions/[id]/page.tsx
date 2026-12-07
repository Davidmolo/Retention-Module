import { CulturePositionDetailPanel } from "@/components/culture/CultureClientPanels";
import { CulturePageHeader } from "@/components/culture/CulturePageHeader";
import { text } from "@/src/constants/text";

export default async function CulturePositionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <CulturePageHeader title={text.culture.positionDetailTitle} />
      <CulturePositionDetailPanel id={id} />
    </>
  );
}