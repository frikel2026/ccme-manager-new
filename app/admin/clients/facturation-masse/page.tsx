import { PortalPage } from "@/components/templates/PortalPage";
import { MassBillingClient } from "@/components/clients/MassBillingClient";
import Link from "next/link";

export default function MassBillingPage() {
  return (
    <PortalPage
      title="Facturation en masse"
      description="Générez des factures récurrentes pour plusieurs clients en une seule opération."
      hideHeader={false}
      actions={
        <Link
          href="/admin/clients"
          className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          ← Clients
        </Link>
      }
    >
      <MassBillingClient />
    </PortalPage>
  );
}
