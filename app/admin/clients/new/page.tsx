import { PortalPage } from "@/components/templates/PortalPage";
import { ClientFormClient } from "@/components/clients/ClientFormClient";
import Link from "next/link";

export default function NewClientPage() {
  return (
    <PortalPage
      title="Nouveau client"
      description="Ajouter un client manuellement au portefeuille."
      hideHeader={false}
      actions={
        <Link
          href="/admin/clients"
          className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          ← Retour aux clients
        </Link>
      }
    >
      <ClientFormClient mode="create" />
    </PortalPage>
  );
}
