import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { CreditsClientsTable } from "@/components/billing/tables/CreditsClientsTable";
import { loadClientCredits } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function CreditsClientsPage() {
  const { connection, data: credits } = await loadClientCredits();

  return (
    <PortalPage title="Crédits clients" description="Encours, limites de crédit et balance âgée." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Crédits clients"
          description="Encours, limites de crédit, balance âgée et risque client."
        />
        <CreditsClientsTable credits={credits} />
      </BillingShell>
    </PortalPage>
  );
}
