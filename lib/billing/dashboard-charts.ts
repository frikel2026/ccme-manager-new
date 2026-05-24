import type { BillingDashboardStats } from "./types";
import { BILLING_CHART } from "@/components/billing/charts/chart-theme";

export function buildPaidUnpaidChart(stats: BillingDashboardStats) {
  return [
    { name: "Payées", value: stats.invoicesPaid, color: BILLING_CHART.paid },
    { name: "Impayées", value: stats.invoicesUnpaid, color: BILLING_CHART.unpaid },
  ].filter((d) => d.value > 0);
}

export function buildVatChart(revenueChart: { month: string; revenue: number }[]) {
  return revenueChart.map((r) => ({
    month: r.month,
    vat: Math.round(r.revenue * 0.2),
  }));
}

export function buildCashFlowChart(revenueChart: { month: string; revenue: number; paid: number }[]) {
  return revenueChart.map((r) => ({
    month: r.month,
    inflow: r.paid,
    outflow: Math.round(r.revenue * 0.35),
  }));
}

export function kpiSparkline(base: number, points = 6): { v: number }[] {
  return Array.from({ length: points }, (_, i) => ({
    v: Math.round(base * (0.7 + (i / points) * 0.35) + (i % 2) * base * 0.05),
  }));
}
