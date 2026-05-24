import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type PendingDoc = {
  id: string;
  period: string | null;
  document_type: string;
  document_label: string;
  is_required: boolean;
  status: string;
  dossier_id: string;
  company_name: string | null;
};

async function loadPendingDocuments(): Promise<{ rows: PendingDoc[]; error: string | null }> {
  if (!isSupabaseAdminConfigured()) {
    return { rows: [], error: null };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("accounting_document_requests")
    .select(
      "id, period, document_type, document_label, is_required, status, dossier_id, accounting_dossiers!inner(company_name)"
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(300);

  if (error) return { rows: [], error: error.message };

  const rows = (data ?? []).map((d) => ({
    id: d.id,
    period: d.period,
    document_type: d.document_type,
    document_label: d.document_label,
    is_required: d.is_required,
    status: d.status,
    dossier_id: d.dossier_id,
    company_name:
      ((d.accounting_dossiers as unknown) as { company_name: string | null } | null)
        ?.company_name ?? null,
  }));

  return { rows, error: null };
}

export default async function Page() {
  const { rows, error } = await loadPendingDocuments();

  return (
    <PortalPage
      title="Documents en attente"
      description="Pièces comptables non encore reçues, tous dossiers confondus."
    >
      <div className="mb-4">
        <Link href="/admin/comptabilite" className="text-sm text-[var(--ccme-accent)] hover:underline">
          ← Retour
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {rows.length === 0 && !error && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white py-16 text-center text-sm text-[var(--ccme-muted)] shadow-sm">
          Aucun document en attente. Tous les dossiers sont à jour.
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Société</th>
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Période</th>
                <th className="px-4 py-3 font-medium">Requis</th>
                <th className="px-4 py-3 font-medium text-right">Dossier</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--ccme-border)] last:border-0">
                  <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                    {r.company_name ?? "—"}
                  </td>
                  <td className="px-4 py-3">{r.document_label}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.period ?? "—"}</td>
                  <td className="px-4 py-3">
                    {r.is_required ? (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                        Obligatoire
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        Optionnel
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/comptabilite/dossiers/${r.dossier_id}`}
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
