import { MissionKanbanClient } from "@/src/components/missions/MissionKanbanClient";

type Props = { params: Promise<{ id: string }> };

export default async function MissionKanbanPage({ params }: Props) {
  const { id } = await params;
  return <MissionKanbanClient missionId={id} />;
}
