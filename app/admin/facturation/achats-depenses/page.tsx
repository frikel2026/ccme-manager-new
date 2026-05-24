import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { AchatsDepensesTable } from "@/components/billing/tables/AchatsDepensesTable";
import { loadExpenses } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function AchatsDepensesPage() {
  const { connection, data: expenses } = await loadExpenses();

  return (
    <PortalPage title="Achats & Dépenses" description="Factures fournisseurs, dépenses et TVA déductible." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Achats & dépenses"
          description="Factures fournisseurs, notes de frais et TVA déductible."
        />
        <AchatsDepensesTable expenses={expenses} connected={connection.mode === "supabase" && connection.tablesReady} />
      </BillingShell>
    </PortalPage>
  );
}
