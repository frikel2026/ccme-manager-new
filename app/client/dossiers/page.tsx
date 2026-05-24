import { PortalPage } from "@/components/templates/PortalPage";
import { LegalActWorkflowCard } from "@/components/legal-acts/LegalActWorkflowCard";
import { mockLegalActInstances } from "@/lib/mock/legal-acts";

const clientActs = mockLegalActInstances.filter(
  (a) => a.clientName === "Atlas Trading SARL"
);

export default function ClientDossiersPage() {
  return (
    <PortalPage
      title="Mes dossiers"
      description="Suivi de vos dossiers juridiques et administratifs en cours auprès du cabinet."
    >
      {clientActs.length > 0 ? (
        <div className="space-y-4">
          {clientActs.map((instance) => (
            <LegalActWorkflowCard key={instance.id} instance={instance} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-[var(--ccme-muted)]">Aucun dossier en cours.</p>
      )}
    </PortalPage>
  );
}
