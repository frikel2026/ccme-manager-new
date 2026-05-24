"use client";

import Link from "next/link";

interface Invoice {
  id: string;
  number: string;
  document_type: string;
  status: string;
  issue_date: string;
  due_date: string;
  total: number;
  paid_amount: number;
  billing_source: string;
  billing_period_start: string;
  billing_period_end: string;
}

interface Receipt {
  id: string;
  receipt_number: string;
  payment_date: string;
  payment_method: string;
  amount_paid: number;
  remaining_amount: number;
  notes: string;
}

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  sent: "Envoyée",
  unpaid: "Impayée",
  partially_paid: "Partiellement payée",
  paid: "Payée",
  fully_paid: "Payée",
  overdue: "En retard",
  cancelled: "Annulée",
};

export function ClientInvoicesTab({ invoices, receipts }: { invoices: Array<Record<string, unknown>>; receipts: Array<Record<string, unknown>> }) {
  const typedInvoices = invoices as unknown as Invoice[];
  const typedReceipts = receipts as unknown as Receipt[];

  const totalUnpaid = typedInvoices
    .filter((i) => !["paid", "fully_paid", "cancelled"].includes(i.status))
    .reduce((sum, i) => sum + (Number(i.total) - Number(i.paid_amount || 0)), 0);

  return (
    <div className="space-y-6">
      {totalUnpaid > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Solde impayé:</strong> {totalUnpaid.toLocaleString()} MAD
        </div>
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white">
        <div className="border-b border-[var(--ccme-border)] px-4 py-3">
          <h3 className="text-sm font-semibold">Factures ({typedInvoices.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">N°</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Date</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Échéance</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Total</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Payé</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Source</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Statut</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {typedInvoices.map((inv) => (
                <tr key={inv.id} className="border-b border-[var(--ccme-border)] last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs">{inv.number}</td>
                  <td className="px-4 py-2.5 text-xs">{inv.issue_date}</td>
                  <td className="px-4 py-2.5 text-xs">{inv.due_date}</td>
                  <td className="px-4 py-2.5 font-medium">{Number(inv.total).toLocaleString()} MAD</td>
                  <td className="px-4 py-2.5">{Number(inv.paid_amount || 0).toLocaleString()} MAD</td>
                  <td className="px-4 py-2.5 text-xs capitalize">{inv.billing_source || "manual"}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${
                      inv.status === "paid" || inv.status === "fully_paid" ? "bg-green-100 text-green-700" :
                      inv.status === "overdue" ? "bg-red-100 text-red-700" :
                      inv.status === "draft" ? "bg-gray-100 text-gray-600" :
                      "bg-amber-100 text-amber-700"
                    }`}>
                      {STATUS_LABELS[inv.status] || inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <Link
                      href={`/admin/facturation/documents/${inv.id}?type=invoice`}
                      className="text-xs text-[var(--ccme-primary)] hover:underline"
                    >
                      Voir
                    </Link>
                  </td>
                </tr>
              ))}
              {typedInvoices.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-[var(--ccme-muted)]">Aucune facture</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white">
        <div className="border-b border-[var(--ccme-border)] px-4 py-3">
          <h3 className="text-sm font-semibold">Reçus de paiement ({typedReceipts.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
              <tr>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">N° Reçu</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Date</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Méthode</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Montant</th>
                <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Reste</th>
              </tr>
            </thead>
            <tbody>
              {typedReceipts.map((r) => (
                <tr key={r.id} className="border-b border-[var(--ccme-border)] last:border-0">
                  <td className="px-4 py-2.5 font-mono text-xs">{r.receipt_number}</td>
                  <td className="px-4 py-2.5 text-xs">{r.payment_date}</td>
                  <td className="px-4 py-2.5 text-xs capitalize">{r.payment_method}</td>
                  <td className="px-4 py-2.5 font-medium text-green-700">{Number(r.amount_paid).toLocaleString()} MAD</td>
                  <td className="px-4 py-2.5">{Number(r.remaining_amount || 0).toLocaleString()} MAD</td>
                </tr>
              ))}
              {typedReceipts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-[var(--ccme-muted)]">Aucun reçu</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
