import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { PaiementsTable } from "@/components/billing/tables/PaiementsTable";
import { loadPayments, loadInvoices } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function PaiementsPage() {
  const [{ connection, data: payments }, { data: invoices }] = await Promise.all([
    loadPayments(),
    loadInvoices(),
  ]);

  const connected = connection.mode === "supabase" && connection.tablesReady;

  return (
    <PortalPage title="Paiements" description="Encaissements, modes de règlement et références." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Paiements"
          description="Encaissements, modes de règlement, références et rapprochement factures."
        />
        <PaiementsTable payments={payments} invoices={invoices} connected={connected} />
      </BillingShell>
    </PortalPage>
  );
}
