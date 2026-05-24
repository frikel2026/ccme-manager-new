import type { TimesheetEntry } from "../types";

export type CostBreakdown = {
  dossierId: string;
  dossierRef?: string;
  totalHours: number;
  billableHours: number;
  internalCost: number;
  revenueEstimate: number;
  marginPct: number;
  hiddenLossHours: number;
};

export function calculateInternalCost(hours: number, hourlyRate: number): number {
  return Math.round(hours * hourlyRate * 100) / 100;
}

export function calculateDossierCosts(
  entries: TimesheetEntry[],
  hourlyRates: Record<string, string | number>,
  billedRatePerHour = 450
): CostBreakdown[] {
  const byDossier = new Map<string, CostBreakdown>();

  for (const e of entries) {
    if (!e.dossier_id) continue;
    const rate = Number(hourlyRates[e.staff_id] ?? 120);
    const cur =
      byDossier.get(e.dossier_id) ??
      ({
        dossierId: e.dossier_id,
        totalHours: 0,
        billableHours: 0,
        internalCost: 0,
        revenueEstimate: 0,
        marginPct: 0,
        hiddenLossHours: 0,
      } satisfies CostBreakdown);

    const h = Number(e.hours);
    cur.totalHours += h;
    if (e.billable) cur.billableHours += h;
    if (e.time_category === "rework" || e.time_category === "waiting") {
      cur.hiddenLossHours += h;
    }
    cur.internalCost += h * rate;
    cur.revenueEstimate += e.billable ? h * billedRatePerHour : 0;
    byDossier.set(e.dossier_id, cur);
  }

  return Array.from(byDossier.values()).map((d) => ({
    ...d,
    totalHours: Math.round(d.totalHours * 100) / 100,
    billableHours: Math.round(d.billableHours * 100) / 100,
    internalCost: Math.round(d.internalCost * 100) / 100,
    revenueEstimate: Math.round(d.revenueEstimate * 100) / 100,
    marginPct:
      d.internalCost > 0
        ? Math.round(((d.revenueEstimate - d.internalCost) / d.internalCost) * 10000) / 100
        : 0,
    hiddenLossHours: Math.round(d.hiddenLossHours * 100) / 100,
  }));
}

export function calculateEmployeeCost(
  staffId: string,
  entries: TimesheetEntry[],
  hourlyRate: number
): { totalHours: number; internalCost: number; billableHours: number } {
  const filtered = entries.filter((e) => e.staff_id === staffId);
  const totalHours = filtered.reduce((s, e) => s + Number(e.hours), 0);
  const billableHours = filtered
    .filter((e) => e.billable)
    .reduce((s, e) => s + Number(e.hours), 0);
  return {
    totalHours: Math.round(totalHours * 100) / 100,
    billableHours: Math.round(billableHours * 100) / 100,
    internalCost: calculateInternalCost(totalHours, hourlyRate),
  };
}
