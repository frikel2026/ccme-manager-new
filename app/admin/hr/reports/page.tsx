import { HrSectionShell } from "@/components/hr/HrSectionShell";

const REPORT_TYPES = [
  { id: "employee", title: "Rapport collaborateur", desc: "Performance, présence, timesheets" },
  { id: "team", title: "Rapport équipe", desc: "Charge, productivité, comparaisons" },
  { id: "client", title: "Charge client", desc: "Heures et coûts par portefeuille" },
  { id: "delays", title: "Rapport retards", desc: "Pointage et obligations en retard" },
  { id: "kpi", title: "KPI managériaux", desc: "Synthèse direction cabinet" },
];

export default function HrReportsPage() {
  return (
    <HrSectionShell
      title="Rapports performance"
      description="Export PDF et Excel — rapports journaliers, mensuels et annuels."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {REPORT_TYPES.map((r) => (
          <div
            key={r.id}
            className="flex flex-col rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm"
          >
            <p className="font-semibold text-[var(--ccme-primary)]">{r.title}</p>
            <p className="mt-1 flex-1 text-sm text-[var(--ccme-muted)]">{r.desc}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" className="rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-medium text-white">
                PDF
              </button>
              <button type="button" className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-xs font-medium">
                Excel
              </button>
            </div>
          </div>
        ))}
      </div>
    </HrSectionShell>
  );
}
