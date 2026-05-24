import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { TeamDashboard } from "@/components/hr/TeamDashboard";
import { loadHrDashboard } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrDashboardPage() {
  const { stats, hoursChart, productivityChart, insights, source } = await loadHrDashboard();

  return (
    <HrSectionShell
      title="Tableau de bord équipe"
      description="Vue consolidée présence, charge, productivité et alertes."
      banner={
        source === "unconfigured" ? (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Supabase non configuré. Configurez la connexion pour afficher les indicateurs réels.
          </div>
        ) : null
      }
    >
      <TeamDashboard
        stats={stats}
        hoursChart={hoursChart}
        productivityChart={productivityChart}
        insights={insights}
      />
    </HrSectionShell>
  );
}
