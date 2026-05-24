"use client";

import { BarChart3, Download } from "lucide-react";
import { BillingKpiCard } from "@/components/billing/ui/BillingKpiCard";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingEmptyState } from "@/components/billing/ui/BillingEmptyState";
import type { BillingDashboardStats } from "@/lib/billing/types";

const REPORTS = [
  { id: "sales", title: "Rapport des ventes", desc: "CA par période, client et article" },
  { id: "unpaid", title: "Factures impayées", desc: "Encours et retards" },
  { id: "vat", title: "TVA collectée", desc: "Synthèse par taux (0 à 20%)" },
  { id: "balance", title: "Balance clients", desc: "Soldes et créances" },
  { id: "methods", title: "Modes de paiement", desc: "Répartition encaissements" },
  { id: "stock", title: "Valeur stock", desc: "Valorisation inventaire" },
  { id: "expenses", title: "Dépenses", desc: "Achats et charges" },
  { id: "margin", title: "Marge brute", desc: "Analyse rentabilité (à venir)" },
] as const;

type Props = {
  stats: BillingDashboardStats;
  invoiceCount: number;
  paymentCount: number;
  expenseCount: number;
  showEmptyHint?: boolean;
};

export function BillingReportingView({ stats, invoiceCount, paymentCount, expenseCount, showEmptyHint }: Props) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <BillingKpiCard
          label="CA du mois"
          value={stats.revenueMonth}
          format={(n) => n.toLocaleString("fr-MA")}
          suffix=" MAD"
          icon={BarChart3}
          trend={12}
        />
        <BillingKpiCard label="Factures" value={invoiceCount} icon={BarChart3} />
        <BillingKpiCard label="Paiements" value={paymentCount} icon={BarChart3} />
        <BillingKpiCard label="Dépenses" value={expenseCount} icon={BarChart3} />
      </div>

      {showEmptyHint && (
        <BillingEmptyState
          title="Pas encore de données"
          description="Générez des factures et paiements pour alimenter vos rapports financiers."
          actionLabel="Voir le tableau de bord"
          onAction={() => window.location.assign("/admin/facturation")}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {REPORTS.map((r) => (
          <button
            key={r.id}
            type="button"
            className="group rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] p-5 text-left shadow-[var(--shadow-card)] transition-all duration-200 hover:border-[var(--billing-navy)]/15 hover:shadow-[var(--billing-shadow-hover)]"
          >
            <div className="flex items-start justify-between">
              <h3 className="text-[14px] font-semibold tracking-tight text-[var(--billing-text)] group-hover:text-[var(--billing-navy)]">
                {r.title}
              </h3>
              <Download className="h-4 w-4 text-[var(--billing-text-muted)] opacity-0 transition group-hover:opacity-100" />
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-[var(--billing-text-muted)]">{r.desc}</p>
            <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-[var(--billing-gold)]">
              Exporter · à venir
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
