import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { FacturesTable } from "@/components/billing/tables/FacturesTable";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BILLING_BASE } from "@/lib/billing/constants";
import { VAT_RATES_MA } from "@/lib/billing/types";
import { loadInvoices } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function FacturesPage() {
  const { connection, data: invoices } = await loadInvoices();

  return (
    <PortalPage title="Factures" description="Émission, paiements partiels, avoirs et échéances." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Factures"
          description={`TVA Maroc : ${VAT_RATES_MA.map((r) => `${r}%`).join(" · ")} — HT / TVA / TTC`}
          actions={
            <Link href={`${BILLING_BASE}/factures/nouveau`}>
              <BillingButton>+ Nouvelle facture</BillingButton>
            </Link>
          }
        />
        <FacturesTable invoices={invoices} connected={connection.mode === "supabase" && connection.tablesReady} />
      </BillingShell>
    </PortalPage>
  );
}
