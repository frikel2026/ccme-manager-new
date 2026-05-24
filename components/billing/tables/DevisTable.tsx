"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { QuoteStatusBadge } from "@/components/billing/BillingStatusBadge";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BILLING_BASE, QUOTE_STATUS_LABELS } from "@/lib/billing/constants";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import type { BillingQuote, QuoteStatus } from "@/lib/billing/types";

type Props = { quotes: BillingQuote[]; connected?: boolean };

export function DevisTable({ quotes, connected }: Props) {
  const refresh = useBillingRefresh();
  const [converting, setConverting] = useState<string | null>(null);

  async function convertToInvoice(quoteId: string) {
    if (!connected) return;
    setConverting(quoteId);
    const res = await billingApi<{ invoice_number: string }>("/api/admin/billing/quotes/convert", {
      method: "POST",
      body: JSON.stringify({ quote_id: quoteId }),
    });
    setConverting(null);
    if (res.ok) {
      refresh();
    }
  }

  async function updateStatus(quoteId: string, status: string) {
    if (!connected) return;
    await billingApi("/api/admin/billing/quotes", {
      method: "PATCH",
      body: JSON.stringify({ id: quoteId, status }),
    });
    refresh();
  }

  async function deleteQuote(quoteId: string) {
    if (!connected) return;
    await billingApi(`/api/admin/billing/quotes?id=${quoteId}`, { method: "DELETE" });
    refresh();
  }

  return (
    <BillingDataTable
      data={quotes}
      searchFields={["number", "clientName", "status", "total"]}
      filterField="status"
      filterOptions={(Object.keys(QUOTE_STATUS_LABELS) as QuoteStatus[]).map((s) => ({
        value: s,
        label: QUOTE_STATUS_LABELS[s],
      }))}
      mobileTitleKey="number"
      mobileSubtitleKey="clientName"
      emptyTitle="Aucun devis"
      emptyDescription="Proposez des offres commerciales et convertissez-les en factures en un clic."
      emptyActionLabel={connected ? "Créer un devis" : undefined}
      onEmptyAction={connected ? () => window.location.assign(`${BILLING_BASE}/devis/nouveau`) : undefined}
      emptyTips={["Définissez une date de validité pour chaque devis", "Convertissez les devis acceptés en facture"]}
      exportFileName="devis-export.csv"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href={`${BILLING_BASE}/devis/nouveau`}>
            <BillingButton>+ Nouveau devis</BillingButton>
          </Link>
        </div>
      }
      columns={[
        {
          key: "number",
          header: "N°",
          sortValue: (q) => q.number,
          exportValue: (q) => q.number,
          render: (q) => <span className="font-semibold text-[var(--billing-navy)]">{q.number}</span>,
        },
        {
          key: "client",
          header: "Client",
          sortValue: (q) => q.clientName ?? "",
          exportValue: (q) => q.clientName ?? "",
          render: (q) => q.clientName ?? "—",
        },
        {
          key: "date",
          header: "Date",
          sortValue: (q) => q.issueDate,
          exportValue: (q) => q.issueDate,
          render: (q) => q.issueDate,
        },
        {
          key: "valid",
          header: "Validité",
          sortValue: (q) => q.validUntil ?? "",
          exportValue: (q) => q.validUntil ?? "",
          render: (q) => q.validUntil ?? "—",
        },
        {
          key: "total",
          header: "Montant TTC",
          sortValue: (q) => q.total,
          exportValue: (q) => String(q.total),
          render: (q) => <span className="tabular-nums">{q.total.toLocaleString("fr-MA")} {q.currency}</span>,
        },
        {
          key: "status",
          header: "Statut",
          sortValue: (q) => q.status,
          exportValue: (q) => QUOTE_STATUS_LABELS[q.status as QuoteStatus] ?? q.status,
          render: (q) => <QuoteStatusBadge status={q.status} />,
        },
        {
          key: "actions",
          header: "",
          render: (q) => (
            <BillingRowActions>
              <Link
                href={`${BILLING_BASE}/documents/${q.id}?type=quote`}
                className="flex items-center gap-2 px-3 py-2 text-[12px] font-medium text-[var(--billing-navy)] hover:bg-[var(--billing-hover)]"
              >
                <Eye className="h-3.5 w-3.5" /> Aperçu / PDF
              </Link>
              {q.status === "draft" && (
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                  onClick={() => updateStatus(q.id, "sent")}
                >
                  Marquer envoyé
                </button>
              )}
              {(q.status === "sent" || q.status === "draft") && (
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]"
                  onClick={() => updateStatus(q.id, "accepted")}
                >
                  Marquer accepté
                </button>
              )}
              {q.status === "accepted" && (
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] font-semibold text-[var(--billing-navy)] hover:bg-[var(--billing-hover)]"
                  disabled={converting === q.id}
                  onClick={() => convertToInvoice(q.id)}
                >
                  {converting === q.id ? "Conversion…" : "Convertir en facture"}
                </button>
              )}
              {q.status !== "converted" && (
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                  onClick={() => deleteQuote(q.id)}
                >
                  Supprimer
                </button>
              )}
            </BillingRowActions>
          ),
        },
      ]}
    />
  );
}
