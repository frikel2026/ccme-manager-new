import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  documentTypeLabels,
  templateStatusLabel,
  templateStatusVariant,
} from "@/lib/legal-erp/documents";
import { getTemplateById } from "@/lib/legal-erp/templates";
import {
  getAllTemplateVariableBindings,
  getVariablesForTemplate,
} from "@/lib/legal-erp/variables";

type PageProps = {
  searchParams: Promise<{ template?: string }>;
};

export default async function ActesJuridiquesVariablesPage({
  searchParams,
}: PageProps) {
  const params = await searchParams;
  const selectedId = params.template;
  const selectedTemplate = selectedId ? getTemplateById(selectedId) : undefined;
  const bindings = getAllTemplateVariableBindings();

  return (
    <PortalPage
      title="Variables des modèles"
      description="Champs de fusion documentaire (mock) — sans parsing DOCX ni base de données."
    >
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link
          href="/admin/actes-juridiques/modeles"
          className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
        >
          ← Modèles juridiques ERP
        </Link>
      </div>

      {selectedTemplate && (
        <section className="mb-8 rounded-xl border border-[var(--ccme-accent)]/30 bg-[var(--ccme-accent)]/5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase text-[var(--ccme-muted)]">
                Configuration
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[var(--ccme-primary)]">
                {selectedTemplate.title}
              </h2>
              <p className="mt-1 font-mono text-xs text-[var(--ccme-muted)]">
                {selectedTemplate.fileName}
              </p>
            </div>
            <StatusBadge
              label={templateStatusLabel(selectedTemplate.status)}
              variant={templateStatusVariant(selectedTemplate.status)}
            />
          </div>
          <p className="mt-3 text-sm text-[var(--ccme-muted)]">
            Type : {documentTypeLabels[selectedTemplate.documentType]} · Opération :{" "}
            {selectedTemplate.operationType}
          </p>
          <div className="mt-4 overflow-hidden rounded-lg border border-[var(--ccme-border)] bg-white">
            <table className="w-full text-sm">
              <thead className="bg-[var(--ccme-surface)]">
                <tr>
                  <th className="px-4 py-2 text-left font-medium text-[var(--ccme-muted)]">
                    Clé
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-[var(--ccme-muted)]">
                    Libellé
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-[var(--ccme-muted)]">
                    Description
                  </th>
                  <th className="px-4 py-2 text-left font-medium text-[var(--ccme-muted)]">
                    Exemple
                  </th>
                </tr>
              </thead>
              <tbody>
                {getVariablesForTemplate(selectedTemplate.id).map((v) => (
                  <tr key={v.key} className="border-t border-[var(--ccme-border)]">
                    <td className="px-4 py-2 font-mono text-xs">{`{{${v.key}}}`}</td>
                    <td className="px-4 py-2 font-medium">{v.label}</td>
                    <td className="px-4 py-2 text-[var(--ccme-muted)]">{v.description}</td>
                    <td className="px-4 py-2 text-[var(--ccme-muted)]">{v.example ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-lg font-semibold text-[var(--ccme-primary)]">
          Tous les modèles et variables associées
        </h2>
        <div className="space-y-4">
          {bindings.map(({ template, variables }) => (
            <article
              key={template.id}
              className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-[var(--ccme-primary)]">{template.title}</p>
                  <p className="font-mono text-xs text-[var(--ccme-muted)]">{template.fileName}</p>
                </div>
                <Link
                  href={`/admin/actes-juridiques/variables?template=${template.id}`}
                  className="text-xs font-semibold text-[var(--ccme-accent)] hover:underline"
                >
                  Configurer
                </Link>
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {variables.map((v) => (
                  <li
                    key={v.key}
                    className="rounded-full bg-[var(--ccme-surface)] px-2.5 py-0.5 font-mono text-xs text-[var(--ccme-primary)]"
                  >
                    {`{{${v.key}}}`}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </PortalPage>
  );
}
