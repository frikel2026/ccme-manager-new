import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { DevisTable } from "@/components/billing/tables/DevisTable";
import { loadQuotes } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function DevisPage() {
  const { connection, data: quotes } = await loadQuotes();
  const connected = connection.mode === "supabase" && connection.tablesReady;

  return (
    <PortalPage title="Devis" description="Création, suivi et conversion en facture." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Devis"
          description="Création, suivi et conversion en facture — workflow commercial complet."
        />
        <DevisTable quotes={quotes} connected={connected} />
      </BillingShell>
    </PortalPage>
  );
}
