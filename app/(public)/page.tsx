import { WorkspaceHome } from "@/components/home/WorkspaceHome";
import { loadExecutiveDashboard } from "@/lib/dashboard/executive-dashboard";

/** Données opérationnelles — KPIs et activité récente */
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const snapshot = await loadExecutiveDashboard();
  return <WorkspaceHome snapshot={snapshot} />;
}
