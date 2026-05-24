import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type ReportRow = {
  id: string;
  period: string | null;
  report_type: string | null;
  status: string;
  file_path: string | null;
  generated_at: string | null;
  dossier_id: string;
  company_name: string | null;
};

async function loadReports(): Promise<{ rows: ReportRow[]; error: string | null }> {
  if (!isSupabaseAdminConfigured()) {
    return { rows: [], error: null };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("accounting_reports")
    .select(
      "id, period, report_type, status, file_path, generated_at, dossier_id, accounting_dossiers!inner(company_name)"
    )
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return { rows: [], error: error.message };

  return {
    rows: (data ?? []).map((r) => ({
      id: r.id,
      period: r.period,
      report_type: r.report_type,
      status: r.status,
      file_path: r.file_path,
      generated_at: r.generated_at,
      dossier_id: r.dossier_id,
      company_name:
        ((r.accounting_dossiers as unknown) as { company_name: string | null } | null)
          ?.company_name ?? null,
    })),
    error: null,
  };
}

const STATUS_COLORS: Record<string, string> = {
  draft: "bg-slate-100 text-slate-600",
  ready: "bg-sky-100 text-sky-800",
  sent: "bg-emerald-100 text-emerald-800",
  archived: "bg-slate-100 text-slate-400",
};

export default async function Page() {
  const { rows, error } = await loadReports();

  return (
    <PortalPage
      title="Reporting comptable"
      description="Rapports mensuels générés et envoyés aux clients."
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
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white py-16 text-center shadow-sm">
          <p className="text-sm text-[var(--ccme-muted)]">
            Reporting en attente des données comptables.
          </p>
          <p className="mt-2 text-xs text-[var(--ccme-muted)]">
            Les rapports apparaîtront ici une fois les dossiers comptables traités.
          </p>
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Société</th>
                <th className="px-4 py-3 font-medium">Période</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Généré le</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-[var(--ccme-border)] last:border-0">
                  <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">
                    {r.company_name ?? "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{r.period ?? "—"}</td>
                  <td className="px-4 py-3">{r.report_type ?? "Mensuel"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        STATUS_COLORS[r.status] ?? "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[var(--ccme-muted)]">
                    {r.generated_at
                      ? new Date(r.generated_at).toLocaleDateString("fr-MA")
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-3">
                      {r.file_path && (
                        <a
                          href={r.file_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[var(--ccme-accent)] hover:underline"
                        >
                          Télécharger
                        </a>
                      )}
                      <Link
                        href={`/admin/comptabilite/dossiers/${r.dossier_id}`}
                        className="text-xs text-[var(--ccme-muted)] hover:underline"
                      >
                        Dossier →
                      </Link>
                    </div>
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
