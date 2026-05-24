import { PortalPage } from "@/components/templates/PortalPage";
import { BillingDashboardView } from "@/components/billing/BillingDashboardView";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingIntegrationsBanner } from "@/components/billing/BillingIntegrationsBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { loadBillingDashboard } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function FacturationDashboardPage() {
  const { connection, data } = await loadBillingDashboard();
  const { stats, revenueChart, topClients, aging } = data;

  return (
    <PortalPage
      title="Facturation — Tableau de bord"
      description="Gestion commerciale, devis, factures, paiements et TVA Maroc."
      hideHeader
    >
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingIntegrationsBanner />
        <BillingSectionHeader
          title="Tableau de bord"
          description="Vue exécutive : CA, encaissements, TVA, créances et trésorerie."
        />
        <BillingDashboardView stats={stats} revenueChart={revenueChart} topClients={topClients} aging={aging} />
      </BillingShell>
    </PortalPage>
  );
}
