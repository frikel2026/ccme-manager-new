import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { RecusTable } from "@/components/billing/tables/RecusTable";
import { getBillingConnectionStatus } from "@/lib/billing/connection";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadInvoices } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function RecusPage() {
  const connection = await getBillingConnectionStatus();
  const connected = connection.mode === "supabase" && connection.tablesReady;

  let receipts: Array<Record<string, unknown>> = [];
  if (connected) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("payment_receipts")
        .select("*, clients(name), invoices(number)")
        .order("payment_date", { ascending: false })
        .limit(200);
      receipts = (data ?? []) as Array<Record<string, unknown>>;
    } catch {}
  }

  const { data: invoices } = await loadInvoices();

  return (
    <PortalPage title="Reçus de paiement" hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Reçus de paiement"
          description="Accusés de règlement — preuve de paiement client."
        />
        <RecusTable receipts={receipts} invoices={invoices} connected={connected} />
      </BillingShell>
    </PortalPage>
  );
}
