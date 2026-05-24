import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type DossierRow = {
  id: string;
  dossier_ref: string | null;
  company_name: string | null;
  status: string;
  vat_regime: string | null;
  payroll: boolean;
  accounting_period: string | null;
  created_at: string;
};

async function loadDossiers(): Promise<{ rows: DossierRow[]; error: string | null }> {
  if (!isSupabaseAdminConfigured()) {
    return { rows: [], error: null };
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("accounting_dossiers")
    .select(
      "id, dossier_ref, company_name, status, vat_regime, payroll, accounting_period, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  return { rows: (data ?? []) as DossierRow[], error: error?.message ?? null };
}

const STATUS_COLORS: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-800",
  suspended: "bg-amber-100 text-amber-800",
  closed: "bg-slate-100 text-slate-600",
};

export default async function Page() {
  const { rows, error } = await loadDossiers();

  return (
    <PortalPage
      title="Dossiers comptables"
      description="Suivi des dossiers d'accompagnement comptable actifs."
    >
      <div className="mb-4 flex items-center gap-4">
        <Link href="/admin/comptabilite" className="text-sm text-[var(--ccme-accent)] hover:underline">
          ← Retour
        </Link>
        <Link
          href="/admin/comptabilite/demandes"
          className="ml-auto text-sm text-[var(--ccme-accent)] hover:underline"
        >
          Voir les demandes en attente →
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {rows.length === 0 && !error && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white py-16 text-center text-sm text-[var(--ccme-muted)] shadow-sm">
          Aucun dossier comptable actif.{" "}
          <Link href="/admin/comptabilite/demandes" className="text-[var(--ccme-accent)] underline">
            Convertir une demande
          </Link>
          .
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Société</th>
                <th className="px-4 py-3 font-medium">Réf.</th>
                <th className="px-4 py-3 font-medium">Période</th>
                <th className="px-4 py-3 font-medium">TVA</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium text-right">Détail</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--ccme-border)] last:border-0">
                  <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                    {r.company_name ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ccme-muted)]">
                    {r.dossier_ref ?? r.id.slice(0, 8)}
                  </td>
                  <td className="px-4 py-3">{r.accounting_period ?? "—"}</td>
                  <td className="px-4 py-3">{r.vat_regime ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[r.status] ?? "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/comptabilite/dossiers/${r.id}`}
                      className="text-xs font-medium text-[var(--ccme-accent)] hover:underline"
                    >
                      Ouvrir →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PortalPage>
  );
}
