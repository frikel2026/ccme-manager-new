"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Banknote,
  FileText,
  Receipt,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { BillingChartCard } from "@/components/billing/ui/BillingChartCard";
import { BillingKpiCard } from "@/components/billing/ui/BillingKpiCard";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BILLING_BASE } from "@/lib/billing/constants";
import {
  buildCashFlowChart,
  buildPaidUnpaidChart,
  buildVatChart,
  kpiSparkline,
} from "@/lib/billing/dashboard-charts";
import type { BillingDashboardStats } from "@/lib/billing/types";

const Charts = dynamic(
  () => import("@/components/billing/charts/BillingCharts").then((m) => ({
    default: function BillingChartsLazy(props: {
      revenueChart: { month: string; revenue: number; paid: number }[];
      topClients: { name: string; revenue: number }[];
      aging: { bucket: string; amount: number }[];
      stats: BillingDashboardStats;
    }) {
      const paidUnpaid = buildPaidUnpaidChart(props.stats);
      const vatData = buildVatChart(props.revenueChart);
      const cashFlow = buildCashFlowChart(props.revenueChart);
      return (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <BillingChartCard title="Chiffre d'affaires" subtitle="CA vs encaissements — courbes lissées" delay={0.05}>
              <m.RevenueAreaChart data={props.revenueChart} />
            </BillingChartCard>
          </div>
          <div className="lg:col-span-4">
            <BillingChartCard title="Payées vs impayées" subtitle="Répartition du portefeuille" delay={0.1}>
              <m.PaidUnpaidChart data={paidUnpaid.length ? paidUnpaid : [{ name: "—", value: 1, color: "#e2e8f0" }]} />
            </BillingChartCard>
          </div>
          <div className="lg:col-span-4">
            <BillingChartCard title="Évolution TVA collectée" delay={0.15}>
              <m.VatLineChart data={vatData} />
            </BillingChartCard>
          </div>
          <div className="lg:col-span-4">
            <BillingChartCard title="Top clients" subtitle="Par chiffre d'affaires" delay={0.2}>
              <m.TopClientsChart data={props.topClients} />
            </BillingChartCard>
          </div>
          <div className="lg:col-span-4">
            <BillingChartCard title="Trésorerie" subtitle="Encaissements vs sorties" delay={0.25}>
              <m.CashFlowChart data={cashFlow} />
            </BillingChartCard>
          </div>
          <div className="lg:col-span-6">
            <BillingChartCard title="Balance âgée" subtitle="Créances par tranche" height="h-[240px]" delay={0.3}>
              <m.AgingDonutChart data={props.aging} />
            </BillingChartCard>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.45 }}
            className="lg:col-span-6 flex flex-col justify-center overflow-hidden rounded-[var(--billing-radius-lg)] border border-dashed border-[var(--billing-border)] bg-gradient-to-br from-[var(--billing-card)] via-white to-[var(--billing-gold-muted)] p-6 shadow-[var(--billing-shadow-sm)] transition hover:shadow-[var(--billing-shadow-md)]"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--billing-text-muted)]">
              Paiements en ligne
            </p>
            <h3 className="mt-2 text-[18px] font-semibold tracking-tight text-[var(--billing-text)]">
              Intégrations prêtes
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-[var(--billing-text-muted)]">
              CMI, Payzone, Stripe, PayPal, virement et QR code — architecture en place.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["CMI", "Payzone", "Stripe", "PayPal"].map((p) => (
                <span
                  key={p}
                  className="rounded-full border border-[var(--billing-border)] bg-white/80 px-3 py-1 text-[10px] font-semibold text-[var(--billing-text-muted)] shadow-sm backdrop-blur-sm"
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href={`${BILLING_BASE}/factures/nouveau`}>
                <BillingButton>+ Nouvelle facture</BillingButton>
              </Link>
              <Link href={`${BILLING_BASE}/devis`}>
                <BillingButton variant="secondary">Devis</BillingButton>
              </Link>
            </div>
          </motion.div>
        </div>
      );
    },
  })),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-5 lg:grid-cols-2">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="billing-skeleton h-[300px] rounded-[var(--billing-radius-lg)]"
          />
        ))}
      </div>
    ),
  }
);

type Props = {
  stats: BillingDashboardStats;
  revenueChart: { month: string; revenue: number; paid: number }[];
  topClients: { name: string; revenue: number }[];
  aging: { bucket: string; amount: number }[];
};

export function BillingDashboardView({ stats, revenueChart, topClients, aging }: Props) {
  return (
    <div className="space-y-7">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <BillingKpiCard
          label="CA du mois"
          value={stats.revenueMonth}
          format={(n) => n.toLocaleString("fr-MA")}
          suffix=" MAD"
          trend={12}
          variant="revenue"
          icon={TrendingUp}
          sparkline={kpiSparkline(stats.revenueMonth / 4)}
          index={0}
        />
        <BillingKpiCard
          label="Factures émises"
          value={stats.invoicesIssued}
          trend={4}
          variant="info"
          icon={Receipt}
          sparkline={kpiSparkline(stats.invoicesIssued * 1000)}
          index={1}
        />
        <BillingKpiCard
          label="Payées"
          value={stats.invoicesPaid}
          trend={8}
          variant="success"
          icon={FileText}
          sparkline={kpiSparkline(stats.invoicesPaid * 800)}
          index={2}
        />
        <BillingKpiCard
          label="Impayées"
          value={stats.invoicesUnpaid}
          trend={-3}
          variant="danger"
          icon={AlertCircle}
          sparkline={kpiSparkline(stats.invoicesUnpaid * 600)}
          index={3}
        />
        <BillingKpiCard
          label="TVA collectée"
          value={stats.vatCollected}
          format={(n) => n.toLocaleString("fr-MA")}
          suffix=" MAD"
          trend={6}
          variant="default"
          icon={Banknote}
          sparkline={kpiSparkline(stats.vatCollected / 5)}
          index={4}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <BillingKpiCard label="Devis en attente" value={stats.quotesPending} variant="info" icon={FileText} index={5} />
        <BillingKpiCard
          label="Paiements reçus"
          value={stats.paymentsReceived}
          format={(n) => n.toLocaleString("fr-MA")}
          suffix=" MAD"
          variant="success"
          icon={Wallet}
          index={6}
        />
        <BillingKpiCard label="Avoirs" value={stats.creditNotes} variant="warning" icon={Receipt} index={7} />
        <BillingKpiCard label="Retards" value={stats.paymentDelays} variant="danger" icon={AlertCircle} index={8} />
        <BillingKpiCard
          label="Solde clients"
          value={stats.clientBalance}
          format={(n) => n.toLocaleString("fr-MA")}
          suffix=" MAD"
          variant="revenue"
          icon={TrendingUp}
          index={9}
        />
      </div>

      <Charts stats={stats} revenueChart={revenueChart} topClients={topClients} aging={aging} />
    </div>
  );
}
