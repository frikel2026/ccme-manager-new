"use client";

import { Package, AlertTriangle, Warehouse } from "lucide-react";
import { BillingDataTable } from "@/components/billing/BillingDataTable";
import { BillingKpiCard } from "@/components/billing/ui/BillingKpiCard";
import { BillingButton } from "@/components/billing/ui/BillingButton";

const MOVEMENT_LABELS: Record<string, string> = {
  entry: "Entrée",
  exit: "Sortie",
  adjustment: "Ajustement",
  inventory: "Inventaire",
};

export type StockMovementRow = {
  id: string;
  articleName: string;
  type: string;
  quantity: number;
  date: string;
  warehouse: string;
};

type Props = {
  movements: StockMovementRow[];
  productCount: number;
  lowStock: number;
};

export function StockSection({ movements, productCount, lowStock }: Props) {
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <BillingKpiCard label="Articles stockés" value={productCount} icon={Package} />
        <BillingKpiCard label="Alertes stock min." value={lowStock} icon={AlertTriangle} trend={lowStock > 0 ? -5 : 0} />
        <BillingKpiCard label="Entrepôt actif" value={1} icon={Warehouse} trendLabel="Principal" />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {(["entry", "exit", "adjustment", "inventory"] as const).map((t) => (
          <BillingButton key={t} variant="secondary" size="sm">
            + {MOVEMENT_LABELS[t]}
          </BillingButton>
        ))}
      </div>
      <BillingDataTable
        data={movements}
        searchFields={["articleName", "type", "warehouse", "date"]}
        filterField="type"
        filterOptions={Object.entries(MOVEMENT_LABELS).map(([value, label]) => ({ value, label }))}
        mobileTitleKey="articleName"
        mobileSubtitleKey="date"
        emptyTitle="Aucun mouvement"
        emptyDescription="Les entrées, sorties et inventaires apparaîtront ici."
        columns={[
          { key: "date", header: "Date", sortValue: (m) => m.date, render: (m) => m.date },
          { key: "article", header: "Article", sortValue: (m) => m.articleName, render: (m) => m.articleName },
          {
            key: "type",
            header: "Type",
            sortValue: (m) => m.type,
            render: (m) => MOVEMENT_LABELS[m.type] ?? m.type,
          },
          { key: "qty", header: "Quantité", sortValue: (m) => m.quantity, render: (m) => m.quantity },
          { key: "wh", header: "Entrepôt", sortValue: (m) => m.warehouse, render: (m) => m.warehouse },
        ]}
      />
    </>
  );
}
