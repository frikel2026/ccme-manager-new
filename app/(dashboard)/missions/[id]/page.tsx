import { MissionDetailClient } from "@/src/components/missions/MissionDetailClient";

type Props = { params: Promise<{ id: string }> };

export default async function MissionDetailPage({ params }: Props) {
  const { id } = await params;
  return <MissionDetailClient missionId={id} />;
}
