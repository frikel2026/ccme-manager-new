import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrAnalyticsCharts } from "@/components/hr/HrAnalyticsCharts";
import { loadAnalyticsComparison } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrAnalyticsPage() {
  const { comparison, trend } = await loadAnalyticsComparison();

  return (
    <HrSectionShell
      title="Analytics productivité"
      description="Comparaisons collaborateurs basées sur pointage, timesheets et tâches."
    >
      <HrAnalyticsCharts comparison={comparison} trend={trend} />
    </HrSectionShell>
  );
}
