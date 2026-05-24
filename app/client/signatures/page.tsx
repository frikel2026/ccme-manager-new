import { ClientPortalShell } from "@/components/erp/ClientPortalShell";
import { ErpEmptyState } from "@/components/erp";

export default function SignaturesPage() {
  return (
    <ClientPortalShell
      title="Signatures électroniques"
      description="Signez vos actes juridiques et documents en toute sécurité."
      links={[{ href: "/client/dossiers", label: "Mes dossiers" }]}
    >
      <ErpEmptyState
        title="Aucune signature en attente"
        description="Lorsque le cabinet vous enverra un document à signer, il apparaîtra ici avec un lien sécurisé."
        tips={[
          "Vous recevrez une notification par email",
          "La signature est conforme eIDAS (phase déploiement)",
        ]}
        actions={[{ label: "Contacter le cabinet", href: "/client/messages", variant: "primary" }]}
      />
    </ClientPortalShell>
  );
}
