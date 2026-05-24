import { PortalPage } from "@/components/templates/PortalPage";
import { ComplianceDashboard } from "@/components/compliance/ComplianceDashboard";
import { ComplianceShell } from "@/components/compliance/ComplianceShell";
import { loadComplianceDashboard } from "@/lib/compliance/data";

export const dynamic = "force-dynamic";

export default async function ComplianceDashboardPage() {
  const { stats, insights, chartDue, chartByCategory, obligations, source } =
    await loadComplianceDashboard();

  return (
    <PortalPage
      title="Conformité — Tableau de bord"
      description="KPI échéances, retards, risques et analytics conformité Maroc."
      hideHeader
    >
      {source === "mock" && (
        <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-900">
          Mode démo — exécutez <code className="font-mono text-[11px]">npm run db:activate-compliance</code>
        </div>
      )}
      <ComplianceShell>
        <ComplianceDashboard
          stats={stats}
          insights={insights}
          chartDue={chartDue}
          chartByCategory={chartByCategory}
          recent={obligations}
        />
      </ComplianceShell>
    </PortalPage>
  );
}
