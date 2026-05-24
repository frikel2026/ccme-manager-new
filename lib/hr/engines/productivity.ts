import type { ProductivityMetrics, TimesheetEntry } from "../types";

/** Efficiency = billable ratio weighted by completion */
export function calculateEfficiencyScore(
  billableHours: number,
  totalHours: number,
  tasksCompleted: number
): number {
  if (totalHours <= 0) return Math.min(tasksCompleted * 5, 50);
  const billableRatio = Math.min(billableHours / totalHours, 1);
  const taskFactor = Math.min(tasksCompleted / 10, 1);
  return Math.round((billableRatio * 70 + taskFactor * 30) * 100) / 100;
}

export function calculateAttendanceScore(
  presentDays: number,
  lateDays: number,
  absentDays: number,
  totalWorkDays: number
): number {
  if (totalWorkDays <= 0) return 0;
  const presentWeight = (presentDays / totalWorkDays) * 100;
  const latePenalty = (lateDays / totalWorkDays) * 15;
  const absentPenalty = (absentDays / totalWorkDays) * 40;
  return Math.max(0, Math.min(100, Math.round(presentWeight - latePenalty - absentPenalty)));
}

export function calculateProfitabilityScore(
  billableHours: number,
  totalHours: number,
  hourlyRate: number,
  billedRateEstimate = 450
): number {
  if (totalHours <= 0 || hourlyRate <= 0) return 0;
  const internalCost = totalHours * hourlyRate;
  const revenueEstimate = billableHours * billedRateEstimate;
  if (internalCost <= 0) return 0;
  const margin = ((revenueEstimate - internalCost) / internalCost) * 100;
  return Math.max(0, Math.min(100, Math.round(margin)));
}

export function aggregateProductivityByStaff(
  timesheets: TimesheetEntry[],
  tasksByStaff: Record<string, number>,
  hourlyRates: Record<string, number>
): ProductivityMetrics[] {
  const byStaff = new Map<
    string,
    { name: string; hours: number; billable: number; tasks: number }
  >();

  for (const ts of timesheets) {
    const key = ts.staff_id;
    const cur = byStaff.get(key) ?? {
      name: ts.staff_name ?? key,
      hours: 0,
      billable: 0,
      tasks: tasksByStaff[key] ?? 0,
    };
    cur.hours += Number(ts.hours);
    if (ts.billable) cur.billable += Number(ts.hours);
    byStaff.set(key, cur);
  }

  return Array.from(byStaff.entries()).map(([staffId, data]) => ({
    staffId,
    staffName: data.name,
    tasksCompleted: data.tasks,
    totalHours: Math.round(data.hours * 100) / 100,
    billableHours: Math.round(data.billable * 100) / 100,
    efficiencyScore: calculateEfficiencyScore(data.billable, data.hours, data.tasks),
    delays: 0,
    attendanceScore: 0,
    profitabilityScore: calculateProfitabilityScore(
      data.billable,
      data.hours,
      hourlyRates[staffId] ?? 120
    ),
  }));
}

export function rankStaffByProductivity(
  metrics: ProductivityMetrics[]
): ProductivityMetrics[] {
  return [...metrics].sort((a, b) => {
    const scoreA = a.efficiencyScore * 0.4 + a.profitabilityScore * 0.4 + a.attendanceScore * 0.2;
    const scoreB = b.efficiencyScore * 0.4 + b.profitabilityScore * 0.4 + b.attendanceScore * 0.2;
    return scoreB - scoreA;
  });
}
