import { ConfigModeleClient } from "@/src/components/juridique/ConfigModeleClient";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ConfigModelePage({ params }: Props) {
  const { id } = await params;
  return <ConfigModeleClient id={id} />;
}
