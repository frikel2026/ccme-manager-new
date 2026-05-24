import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  documentTypeLabels,
  formatLegalForms,
  operationTypeLabels,
  requirementStatusVariant,
  templateStatusLabel,
  templateStatusVariant,
} from "@/lib/legal-erp/documents";
import { getTemplateById, legalErpTemplates } from "@/lib/legal-erp/templates";

type PageProps = {
  searchParams: Promise<{ id?: string }>;
};

export default async function ActesJuridiquesModelesPage({ searchParams }: PageProps) {
  const { id } = await searchParams;
  const selected = id ? getTemplateById(id) : undefined;

  const mandatoryCount = legalErpTemplates.filter(
    (t) => t.requirementStatus === "Obligatoire"
  ).length;

  return (
    <PortalPage
      title="Modèles juridiques ERP"
      description="Classification des modèles documentaires CCME — métadonnées mock (sans parsing DOCX)."
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href="/admin/actes-juridiques"
          className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
        >
          ← Actes juridiques
        </Link>
        <Link
          href="/juridique/modeles"
          className="rounded-lg border border-[var(--ccme-border)] bg-[var(--ccme-accent)]/10 px-4 py-2 text-sm font-semibold text-[var(--ccme-accent)] hover:bg-[var(--ccme-accent)]/20"
        >
          Ouvrir la configuration ERP (Supabase) →
        </Link>
        <Link
          href="/admin/actes-juridiques/variables"
          className="rounded-lg border border-[var(--ccme-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
        >
          Variables des modèles
        </Link>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-[var(--ccme-muted)]">
            Modèles classés
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--ccme-primary)]">
            {legalErpTemplates.length}
          </p>
        </div>
        <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-[var(--ccme-muted)]">
            Obligatoires
          </p>
          <p className="mt-1 text-2xl font-bold text-red-700">{mandatoryCount}</p>
        </div>
        <div className="rounded-lg border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
          <p className="text-xs font-medium uppercase text-[var(--ccme-muted)]">
            À revoir
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {legalErpTemplates.filter((t) => t.status === "to_review").length}
          </p>
        </div>
      </div>

      {selected && (
        <section className="mb-6 rounded-xl border border-[var(--ccme-accent)]/30 bg-[var(--ccme-accent)]/5 p-5">
          <h2 className="text-lg font-semibold text-[var(--ccme-primary)]">{selected.title}</h2>
          <p className="mt-1 font-mono text-sm text-[var(--ccme-muted)]">{selected.fileName}</p>
          <p className="mt-2 text-sm text-[var(--ccme-muted)]">
            {documentTypeLabels[selected.documentType]} · {operationTypeLabels[selected.operationType]} · {formatLegalForms(selected.legalForms)}
          </p>
          {selected.note && <p className="mt-2 text-sm">{selected.note}</p>}
          {selected.condition && <p className="mt-1 text-sm text-amber-800">{selected.condition}</p>}
          <div className="mt-4 flex gap-2">
            <Link
              href={`/admin/actes-juridiques/variables?template=${selected.id}`}
              className="rounded border border-black bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-neutral-800"
            >
              Configurer les variables
            </Link>
            <Link
              href="/admin/actes-juridiques/modeles"
              className="rounded border border-[var(--ccme-border)] px-3 py-1.5 text-xs font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
            >
              Fermer
            </Link>
          </div>
        </section>
      )}

      <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Fichier
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Titre
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Type document
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Forme juridique
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Exigence
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Statut
              </th>
              <th className="px-4 py-3 text-right font-medium text-[var(--ccme-muted)]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {legalErpTemplates.map((template) => (
              <tr
                key={template.id}
                className="border-b border-[var(--ccme-border)] last:border-0 hover:bg-[var(--ccme-surface)]/50"
              >
                <td className="px-4 py-3">
                  <span className="font-mono text-xs text-[var(--ccme-primary)]">
                    {template.fileName}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-[var(--ccme-primary)]">{template.title}</p>
                  {template.note && (
                    <p className="mt-0.5 text-xs text-[var(--ccme-muted)]">{template.note}</p>
                  )}
                  {template.condition && (
                    <p className="mt-0.5 text-xs text-amber-800">{template.condition}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-[var(--ccme-muted)]">
                  {documentTypeLabels[template.documentType]}
                  {template.subType && (
                    <span className="mt-0.5 block text-xs">({template.subType})</span>
                  )}
                </td>
                <td className="max-w-[180px] px-4 py-3 text-xs text-[var(--ccme-muted)]">
                  {formatLegalForms(template.legalForms)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={template.requirementStatus}
                    variant={requirementStatusVariant(template.requirementStatus)}
                  />
                </td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={templateStatusLabel(template.status)}
                    variant={templateStatusVariant(template.status)}
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/admin/actes-juridiques/modeles?id=${template.id}`}
                      className="rounded border border-[var(--ccme-border)] px-2.5 py-1 text-xs font-medium text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
                    >
                      Voir
                    </Link>
                    <Link
                      href={`/admin/actes-juridiques/variables?template=${template.id}`}
                      className="rounded border border-black bg-black px-2.5 py-1 text-xs font-medium text-white hover:bg-neutral-800"
                    >
                      Configurer
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
