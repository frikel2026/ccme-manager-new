import { PortalPage } from "@/components/templates/PortalPage";
import { ClientImportClient } from "@/components/clients/ClientImportClient";
import Link from "next/link";

export default function ImportPage() {
  return (
    <PortalPage
      title="Import Clients Excel"
      description="Importez le fichier CCME CLIENTS.xlsx pour alimenter la base clients."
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
      <ClientImportClient />
    </PortalPage>
  );
}
