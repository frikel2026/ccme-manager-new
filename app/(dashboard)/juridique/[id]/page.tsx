import { ActeFormClient } from "@/src/components/juridique/ActeFormClient";

type Props = { params: Promise<{ id: string }> };

export default async function ActeDetailPage({ params }: Props) {
  const { id } = await params;
  return <ActeFormClient acteId={id} />;
}
