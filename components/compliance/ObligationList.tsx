"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { COMPLIANCE_BASE, CATEGORY_LABELS, SUBCATEGORY_LABELS } from "@/lib/compliance/constants";
import type { ClientObligation, ComplianceCategory, ObligationStatus } from "@/lib/compliance/types";
import { OBLIGATION_STATUSES } from "@/lib/compliance/types";
import { ObligationStatusBadge } from "./ObligationStatusBadge";
import { cn } from "@/lib/utils";

type Props = {
  obligations: ClientObligation[];
  initialCategory?: string | null;
  initialSubcategory?: string | null;
};

export function ObligationList({ obligations, initialCategory, initialSubcategory }: Props) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory ?? "");
  const [subcategoryFilter, setSubcategoryFilter] = useState(initialSubcategory ?? "");

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return obligations.filter((o) => {
      if (categoryFilter && o.category !== categoryFilter) return false;
      if (subcategoryFilter && o.subcategory !== subcategoryFilter) return false;
      if (statusFilter && o.status !== statusFilter) return false;
      if (q && !`${o.title} ${o.clientName} ${o.obligationCode}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [obligations, query, statusFilter, categoryFilter, subcategoryFilter]);

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 -mx-1 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white/95 p-4 shadow-sm backdrop-blur-md">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted-light)]" strokeWidth={1.5} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher obligation, client, code..."
              className="w-full rounded-[var(--radius-md)] border border-[var(--ccme-border)] py-2 pl-9 pr-3 text-[13px] outline-none focus:border-[var(--ccme-primary)]/30 focus:ring-2 focus:ring-[var(--ccme-primary)]/10"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-[var(--radius-md)] border border-[var(--ccme-border)] px-3 py-2 text-[12px]"
          >
            <option value="">Toutes catégories</option>
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={subcategoryFilter}
            onChange={(e) => setSubcategoryFilter(e.target.value)}
            className="rounded-[var(--radius-md)] border border-[var(--ccme-border)] px-3 py-2 text-[12px]"
          >
            <option value="">Sous-catégorie</option>
            {Object.entries(SUBCATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[var(--radius-md)] border border-[var(--ccme-border)] px-3 py-2 text-[12px]"
          >
            <option value="">Tous statuts</option>
            {OBLIGATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 text-[11px] text-[var(--ccme-muted-light)]">
          {filtered.length} obligation(s) · Centre de conformité Maroc
        </p>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-card)]">
        <table className="w-full text-[12px]">
          <thead className="sticky top-0 bg-[var(--ccme-surface)]/80 backdrop-blur-sm">
            <tr className="border-b border-[var(--ccme-border)] text-left text-[10px] font-semibold uppercase tracking-wider text-[var(--ccme-muted-light)]">
              <th className="px-4 py-3">Obligation</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Échéance</th>
              <th className="px-4 py-3">Risque</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Paiement</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => (
              <tr
                key={o.id}
                className={cn(
                  "border-b border-[var(--ccme-border)] transition-colors hover:bg-[var(--ccme-surface)]/40",
                  o.status === "en_retard" && "bg-red-50/30"
                )}
              >
                <td className="px-4 py-3">
                  <Link href={`${COMPLIANCE_BASE}/${o.id}`} className="font-medium text-[var(--ccme-primary)] hover:text-[var(--ccme-accent)]">
                    {o.title}
                  </Link>
                  {o.fiscalPeriod && (
                    <p className="text-[10px] text-[var(--ccme-muted-light)]">{o.fiscalPeriod}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-[var(--ccme-muted)]">
                  {SUBCATEGORY_LABELS[o.subcategory] ?? o.subcategory}
                </td>
                <td className="px-4 py-3">{o.clientName ?? "—"}</td>
                <td className="px-4 py-3 tabular-nums font-medium">{o.dueDate}</td>
                <td className="px-4 py-3">
                  <span
                    className={cn(
                      "text-[10px] font-semibold uppercase",
                      o.riskLevel === "critical" || o.riskLevel === "high"
                        ? "text-red-600"
                        : "text-[var(--ccme-muted)]"
                    )}
                  >
                    {o.riskLevel}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <ObligationStatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 capitalize text-[var(--ccme-muted)]">{o.paymentStatus ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="px-6 py-12 text-center text-[13px] text-[var(--ccme-muted)]">Aucune obligation trouvée</p>
        )}
      </div>
    </div>
  );
}
