import Link from "next/link";
import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import { loadDossierAssignments } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrAssignmentsPage() {
  const { rows } = await loadDossierAssignments();

  return (
    <HrSectionShell
      title="Affectation dossiers"
      description="Répartition clients, obligations et équipes par priorité et complexité."
    >
      {rows.length === 0 ? (
        <HrEmptyState
          title="Aucun dossier actif affecté"
          description="Créez des dossiers et assignez un responsable depuis le module Dossiers."
          action={
            <Link href="/admin/dossiers" className="btn-primary">
              Voir les dossiers
            </Link>
          }
        />
      ) : (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-[var(--ccme-surface)]">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--ccme-muted)]">Dossier</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--ccme-muted)]">Client</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--ccme-muted)]">Responsable</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--ccme-muted)]">Priorité</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-[var(--ccme-muted)]">Charge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ccme-border)]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--ccme-surface)]/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/dossiers/${row.id}`} className="font-medium text-[var(--ccme-accent)] hover:underline">
                      {row.ref}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{row.client}</td>
                  <td className="px-4 py-3">{row.staff}</td>
                  <td className="px-4 py-3">{row.priority}</td>
                  <td className="px-4 py-3 text-[var(--ccme-muted)]">{row.load}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </HrSectionShell>
  );
}
