import type { PeriodFilter } from "./types";

export function resolvePeriodRange(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string
): { from: string; to: string; label: string } {
  const now = new Date();
  const to = customTo ?? now.toISOString().slice(0, 10);

  if (period === "custom" && customFrom) {
    return { from: customFrom, to, label: `${customFrom} → ${to}` };
  }

  const start = new Date(now);
  if (period === "today") {
    const d = now.toISOString().slice(0, 10);
    return { from: d, to: d, label: "Aujourd'hui" };
  }
  if (period === "week") {
    const day = now.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(now.getDate() - diff);
    return { from: start.toISOString().slice(0, 10), to, label: "Cette semaine" };
  }
  if (period === "month") {
    start.setDate(1);
    return { from: start.toISOString().slice(0, 10), to, label: "Ce mois" };
  }
  if (period === "quarter") {
    const q = Math.floor(now.getMonth() / 3) * 3;
    start.setMonth(q, 1);
    return { from: start.toISOString().slice(0, 10), to, label: "Ce trimestre" };
  }
  if (period === "year") {
    start.setMonth(0, 1);
    return { from: start.toISOString().slice(0, 10), to, label: "Cette année" };
  }

  start.setDate(1);
  return { from: start.toISOString().slice(0, 10), to, label: "Ce mois" };
}
