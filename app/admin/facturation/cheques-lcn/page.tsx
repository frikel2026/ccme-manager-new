import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { ChequesLcnTable } from "@/components/billing/tables/ChequesLcnTable";
import { loadChequesLcn } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function ChequesLcnPage() {
  const { connection, data: items } = await loadChequesLcn();

  return (
    <PortalPage title="Chèques & LCN" description="Suivi des effets, échéances et alertes." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Chèques & LCN"
          description="Suivi des effets de commerce, échéances, remises et alertes d'impayés."
        />
        <ChequesLcnTable items={items} connected={connection.mode === "supabase" && connection.tablesReady} />
      </BillingShell>
    </PortalPage>
  );
}
