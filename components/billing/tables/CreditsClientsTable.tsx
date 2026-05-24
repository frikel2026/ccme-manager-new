"use client";

import { BillingDataTable } from "@/components/billing/BillingDataTable";
import type { ClientCredit } from "@/lib/billing/types";
import { cn } from "@/lib/utils";

const RISK_COLORS: Record<ClientCredit["riskLevel"], string> = {
  low: "bg-emerald-100 text-emerald-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

type Props = { credits: ClientCredit[] };

export function CreditsClientsTable({ credits }: Props) {
  return (
    <BillingDataTable
      data={credits}
      searchFields={["clientName", "riskLevel", "currentBalance", "creditLimit"]}
      emptyTitle="Aucun encours client"
      emptyDescription="Définissez les plafonds de crédit et suivez la balance âgée."
      columns={[
        { key: "client", header: "Client", render: (c) => <span className="font-semibold">{c.clientName}</span> },
        { key: "limit", header: "Plafond", render: (c) => `${c.creditLimit.toLocaleString("fr-MA")} MAD` },
        {
          key: "balance",
          header: "Solde",
          render: (c) => {
            const over = c.currentBalance > c.creditLimit;
            return (
              <span className={over ? "font-semibold text-red-700" : ""}>
                {c.currentBalance.toLocaleString("fr-MA")} MAD
                {over && " ⚠ Dépassement"}
              </span>
            );
          },
        },
        {
          key: "risk",
          header: "Risque",
          render: (c) => (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                RISK_COLORS[c.riskLevel]
              )}
            >
              {c.riskLevel}
            </span>
          ),
        },
        { key: "a30", header: "0-30j", render: (c) => c.aging0_30.toLocaleString("fr-MA") },
        { key: "a60", header: "31-60j", render: (c) => c.aging31_60.toLocaleString("fr-MA") },
        { key: "a90", header: "61-90j", render: (c) => c.aging61_90.toLocaleString("fr-MA") },
        { key: "a90p", header: "+90j", render: (c) => c.aging90Plus.toLocaleString("fr-MA") },
      ]}
    />
  );
}
