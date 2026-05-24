import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getLegalActTypeById } from "@/lib/legal-acts/registry";
import { mockActTemplates } from "@/lib/mock/legal-acts";

const categoryLabels: Record<string, string> = {
  constitution: "Constitution",
  modification: "Modification",
  governance: "Gouvernance",
  capital: "Capital",
  activity: "Activité",
  termination: "Cessation",
};

export default function ModelesActesPage() {
  return (
    <PortalPage
      title="Modèles d'actes"
      description="Bibliothèque interne de modèles documentaires pour la rédaction des actes juridiques."
    >
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Modèle
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Catégorie
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Acte associé
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Version
              </th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">
                Mis à jour
              </th>
            </tr>
          </thead>
          <tbody>
            {mockActTemplates.map((template) => {
              const actType = getLegalActTypeById(template.actTypeId);
              return (
                <tr
                  key={template.id}
                  className="border-b border-[var(--ccme-border)] last:border-0"
                >
                  <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                    {template.name}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={categoryLabels[template.category] ?? template.category}
                      variant="neutral"
                    />
                  </td>
                  <td className="px-4 py-3 text-[var(--ccme-muted)]">
                    {actType?.labelFr ?? "—"}
                  </td>
                  <td className="px-4 py-3">v{template.version}</td>
                  <td className="px-4 py-3 text-[var(--ccme-muted)]">
                    {template.updatedAt}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
