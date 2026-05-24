import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { KpiCard } from "@/components/hr/KpiCard";
import { HrEmptyState } from "@/components/hr/HrEmptyState";
import { calculateDossierCosts } from "@/lib/hr/engines/cost";
import { loadStaffList, loadTimesheets } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrCostsPage() {
  const { entries } = await loadTimesheets(200);
  const { staff } = await loadStaffList();
  const rates: Record<string, number> = {};
  for (const s of staff) {
    if (s.hourly_rate != null && s.hourly_rate > 0) rates[s.id] = s.hourly_rate;
  }
  const costs = calculateDossierCosts(entries, rates);

  const totalCost = costs.reduce((s, c) => s + c.internalCost, 0);
  const totalRevenue = costs.reduce((s, c) => s + c.revenueEstimate, 0);

  return (
    <HrSectionShell
      title="Coûts & rentabilité"
      description="Coût par dossier, collaborateur, temps facturable vs interne."
    >
      {costs.length === 0 ? (
        <HrEmptyState
          title="Aucun coût calculable"
          description="Saisissez des timesheets liés à des dossiers et définissez les taux horaires des collaborateurs."
        />
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <KpiCard label="Coût interne total" value={`${Math.round(totalCost)} MAD`} accent="bg-red-100 text-red-800" />
            <KpiCard label="Revenu estimé" value={`${Math.round(totalRevenue)} MAD`} accent="bg-emerald-100 text-emerald-800" />
            <KpiCard
              label="Marge globale"
              value={totalCost > 0 ? `${Math.round(((totalRevenue - totalCost) / totalCost) * 100)}%` : "—"}
              accent="bg-violet-100 text-violet-800"
            />
          </div>
          <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[var(--ccme-muted)]">
                  <th className="pb-3">Dossier</th>
                  <th className="pb-3">Heures</th>
                  <th className="pb-3">Coût interne</th>
                  <th className="pb-3">Marge %</th>
                  <th className="pb-3">Pertes cachées</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ccme-border)]">
                {costs.map((c) => (
                  <tr key={c.dossierId}>
                    <td className="py-3 font-medium">{c.dossierId}</td>
                    <td className="py-3">{c.totalHours}h</td>
                    <td className="py-3">{c.internalCost} MAD</td>
                    <td className="py-3">{c.marginPct}%</td>
                    <td className="py-3 text-amber-700">{c.hiddenLossHours}h</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </HrSectionShell>
  );
}
