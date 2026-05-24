import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

type DocRow = {
  id: string;
  period: string | null;
  document_type: string;
  document_label: string;
  is_required: boolean;
  status: string;
  due_date: string | null;
  received_at: string | null;
};

type TaskRow = {
  id: string;
  task_type: string;
  task_label: string;
  period: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  completed_at: string | null;
};

type MonthlyRow = {
  id: string;
  period: string;
  documents_status: string;
  accounting_status: string;
  vat_status: string;
  payroll_status: string;
  reporting_status: string;
};

const DOC_STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  received: "bg-emerald-100 text-emerald-800",
  incomplete: "bg-orange-100 text-orange-800",
  rejected: "bg-red-100 text-red-800",
  waived: "bg-slate-100 text-slate-500",
};

const TASK_STATUS_COLORS: Record<string, string> = {
  todo: "bg-slate-100 text-slate-600",
  in_progress: "bg-sky-100 text-sky-800",
  done: "bg-emerald-100 text-emerald-800",
  blocked: "bg-red-100 text-red-800",
  cancelled: "bg-slate-100 text-slate-400",
};

async function loadDossier(id: string) {
  if (!isSupabaseAdminConfigured()) return null;

  const admin = createAdminClient();
  const [dosRes, docsRes, tasksRes, monthlyRes] = await Promise.all([
    admin.from("accounting_dossiers").select("*").eq("id", id).single(),
    admin.from("accounting_document_requests").select("*").eq("dossier_id", id).order("created_at"),
    admin.from("accounting_tasks").select("*").eq("dossier_id", id).order("created_at"),
    admin.from("accounting_monthly_status").select("*").eq("dossier_id", id).order("period", { ascending: false }),
  ]);

  if (dosRes.error || !dosRes.data) return null;

  return {
    dossier: dosRes.data as Record<string, unknown>,
    documents: (docsRes.data ?? []) as DocRow[],
    tasks: (tasksRes.data ?? []) as TaskRow[],
    monthlyStatus: (monthlyRes.data ?? []) as MonthlyRow[],
  };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  const data = await loadDossier(id);

  if (!data) notFound();

  const { dossier, documents, tasks, monthlyStatus } = data;
  const pendingDocs = documents.filter((d) => d.status === "pending").length;
  const doneTasks = tasks.filter((t) => t.status === "done").length;

  return (
    <PortalPage
      title={String(dossier.company_name ?? "Dossier comptable")}
      description={`Réf. ${String(dossier.dossier_ref ?? id.slice(0, 8))} · Période ${String(dossier.accounting_period ?? "—")}`}
    >
      <div className="mb-5">
        <Link href="/admin/comptabilite/dossiers" className="text-sm text-[var(--ccme-accent)] hover:underline">
          ← Retour aux dossiers
        </Link>
      </div>

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Documents en attente", value: pendingDocs, color: "bg-amber-100 text-amber-800" },
          { label: "Tâches terminées",     value: `${doneTasks}/${tasks.length}`, color: "bg-emerald-100 text-emerald-800" },
          { label: "Statut dossier",       value: String(dossier.status), color: "bg-sky-100 text-sky-800" },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
            <p className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${k.color}`}>{k.value}</p>
            <p className="mt-1 text-sm font-medium text-[var(--ccme-primary)]">{k.label}</p>
          </div>
        ))}
      </div>

      {/* Suivi mensuel */}
      {monthlyStatus.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-3 text-base font-semibold text-[var(--ccme-primary)]">
            Suivi mensuel
          </h2>
          <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
            <table className="w-full min-w-[700px] text-xs">
              <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-[var(--ccme-muted)]">
                <tr>
                  {["Période","Documents","Comptabilité","TVA","Paie","Reporting"].map((h) => (
                    <th key={h} className="px-4 py-2 text-left font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {monthlyStatus.map((m) => (
                  <tr key={m.id} className="border-b border-[var(--ccme-border)] last:border-0">
                    <td className="px-4 py-2 font-mono font-medium">{m.period}</td>
                    <td className="px-4 py-2">{m.documents_status}</td>
                    <td className="px-4 py-2">{m.accounting_status}</td>
                    <td className="px-4 py-2">{m.vat_status}</td>
                    <td className="px-4 py-2">{m.payroll_status}</td>
                    <td className="px-4 py-2">{m.reporting_status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Documents */}
      <section className="mb-6">
        <h2 className="mb-3 text-base font-semibold text-[var(--ccme-primary)]">
          Documents requis ({documents.length})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Document</th>
                <th className="px-4 py-3 font-medium">Période</th>
                <th className="px-4 py-3 font-medium">Requis</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Reçu le</th>
              </tr>
            </thead>
            <tbody>
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ccme-muted)]">
                    Aucun document configuré.
                  </td>
                </tr>
              ) : (
                documents.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--ccme-border)] last:border-0">
                    <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{d.document_label}</td>
                    <td className="px-4 py-3 font-mono text-xs">{d.period ?? "—"}</td>
                    <td className="px-4 py-3">{d.is_required ? "Oui" : "Non"}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${DOC_STATUS_COLORS[d.status] ?? "bg-slate-100 text-slate-600"}`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ccme-muted)]">
                      {d.received_at ? new Date(d.received_at).toLocaleDateString("fr-MA") : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Tâches */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-[var(--ccme-primary)]">
          Tâches ({tasks.length})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full min-w-[600px] text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] text-left text-[var(--ccme-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">Tâche</th>
                <th className="px-4 py-3 font-medium">Période</th>
                <th className="px-4 py-3 font-medium">Priorité</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Terminée le</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--ccme-muted)]">
                    Aucune tâche configurée.
                  </td>
                </tr>
              ) : (
                tasks.map((t) => (
                  <tr key={t.id} className="border-b border-[var(--ccme-border)] last:border-0">
                    <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{t.task_label}</td>
                    <td className="px-4 py-3 font-mono text-xs">{t.period ?? "—"}</td>
                    <td className="px-4 py-3 text-xs capitalize">{t.priority}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TASK_STATUS_COLORS[t.status] ?? "bg-slate-100 text-slate-600"}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ccme-muted)]">
                      {t.completed_at ? new Date(t.completed_at).toLocaleDateString("fr-MA") : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </PortalPage>
  );
}
