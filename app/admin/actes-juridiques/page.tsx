import { PortalPage } from "@/components/templates/PortalPage";
import { LegalActWorkflowCard } from "@/components/legal-acts/LegalActWorkflowCard";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { legalActTypes } from "@/lib/legal-acts/registry";
import { mockLegalActInstances } from "@/lib/mock/legal-acts";

export default function ActesJuridiquesPage() {
  return (
    <PortalPage
      title="Actes juridiques"
      description="Suivi des créations, modifications et actes statutaires en cours."
    >
      <section className="mb-10">
        <h2 className="mb-4 text-[15px] font-semibold text-[var(--ccme-primary)]">
          Dossiers en cours
        </h2>
        <div className="space-y-3">
          {mockLegalActInstances.map((instance) => (
            <LegalActWorkflowCard key={instance.id} instance={instance} />
          ))}
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-[15px] font-semibold text-[var(--ccme-primary)]">
          Modèles juridiques ERP
        </h2>
        <p className="mb-4 text-[13px] text-[var(--ccme-muted)]">
          Bibliothèque classifiée des modèles documentaires CCME (STATUTS, RC, procurations, etc.).
        </p>
        <div className="flex flex-wrap gap-2.5">
          <a href="/admin/actes-juridiques/modeles" className="btn-primary">
            Voir les modèles
          </a>
          <a href="/admin/actes-juridiques/variables" className="btn-secondary">
            Variables
          </a>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-[15px] font-semibold text-[var(--ccme-primary)]">
          Catalogue des actes
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {legalActTypes.map((act) => (
            <ServiceCard
              key={act.id}
              title={act.labelFr}
              description={act.description}
              href={act.publicHref}
            />
          ))}
        </div>
      </section>
    </PortalPage>
  );
}
