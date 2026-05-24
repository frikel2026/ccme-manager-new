"use client";

import { useState } from "react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { PAYMENT_METHOD_LABELS } from "@/lib/billing/constants";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import type { BillingInvoice, BillingPayment, PaymentMethod } from "@/lib/billing/types";
import { PAYMENT_METHODS } from "@/lib/billing/types";

type Props = {
  payments: BillingPayment[];
  invoices?: BillingInvoice[];
  connected?: boolean;
};

export function PaiementsTable({ payments, invoices = [], connected }: Props) {
  const refresh = useBillingRefresh();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    invoice_id: "",
    amount: "",
    method: "bank_transfer" as string,
    reference: "",
    payment_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const unpaidInvoices = invoices.filter(
    (i) => i.status !== "paid" && i.status !== "cancelled" && i.documentType !== "credit_note"
  );

  async function handleSave() {
    if (!connected || !form.amount) return;
    setSaving(true);

    const selectedInvoice = unpaidInvoices.find((i) => i.id === form.invoice_id);

    await billingApi("/api/admin/billing/payments", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: form.invoice_id || null,
        client_id: null,
        amount: Number(form.amount),
        method: form.method,
        reference: form.reference || null,
        payment_date: form.payment_date,
        notes: form.notes || null,
      }),
    });

    setSaving(false);
    setShowModal(false);
    setForm({ invoice_id: "", amount: "", method: "bank_transfer", reference: "", payment_date: new Date().toISOString().slice(0, 10), notes: "" });
    refresh();
  }

  async function handleDelete(id: string) {
    if (!connected) return;
    await billingApi(`/api/admin/billing/payments?id=${id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <>
      <BillingDataTable
        data={payments}
        searchFields={["clientName", "invoiceNumber", "reference", "amount", "method", "status"]}
        emptyTitle="Aucun paiement"
        emptyDescription="Suivez les encaissements par virement, chèque, carte ou espèces."
        emptyActionLabel={connected ? "Enregistrer un paiement" : undefined}
        onEmptyAction={connected ? () => setShowModal(true) : undefined}
        actions={
          <BillingButton disabled={!connected} onClick={() => setShowModal(true)}>
            + Enregistrer paiement
          </BillingButton>
        }
        columns={[
          { key: "client", header: "Client", sortValue: (p) => p.clientName ?? "", render: (p) => p.clientName ?? "—" },
          { key: "invoice", header: "Facture", sortValue: (p) => p.invoiceNumber ?? "", render: (p) => p.invoiceNumber ?? "—" },
          {
            key: "amount",
            header: "Montant",
            sortValue: (p) => p.amount,
            render: (p) => <span className="font-semibold tabular-nums">{p.amount.toLocaleString("fr-MA")} MAD</span>,
          },
          { key: "date", header: "Date", sortValue: (p) => p.paymentDate, render: (p) => p.paymentDate },
          {
            key: "method",
            header: "Mode",
            render: (p) => PAYMENT_METHOD_LABELS[p.method as PaymentMethod] ?? p.method,
          },
          { key: "ref", header: "Référence", render: (p) => p.reference ?? "—" },
          {
            key: "status",
            header: "Statut",
            render: (p) => (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                p.status === "completed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}>
                {p.status === "completed" ? "Complété" : p.status}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            render: (p) => (
              <BillingRowActions>
                <button
                  type="button"
                  className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50"
                  disabled={!connected}
                  onClick={() => handleDelete(p.id)}
                >
                  Supprimer
                </button>
              </BillingRowActions>
            ),
          },
        ]}
      />

      <BillingModal open={showModal} title="Enregistrer un paiement" onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                Facture associée
              </label>
              <select
                value={form.invoice_id}
                onChange={(e) => {
                  const inv = unpaidInvoices.find((i) => i.id === e.target.value);
                  setForm((f) => ({
                    ...f,
                    invoice_id: e.target.value,
                    amount: inv ? String(inv.total - inv.paidAmount) : f.amount,
                  }));
                }}
                className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
              >
                <option value="">— Aucune (paiement libre) —</option>
                {unpaidInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.number} — {inv.clientName ?? "Sans client"} — Solde: {(inv.total - inv.paidAmount).toLocaleString("fr-MA")} MAD
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                  Montant (MAD)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                  Date
                </label>
                <input
                  type="date"
                  value={form.payment_date}
                  onChange={(e) => setForm((f) => ({ ...f, payment_date: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                  Mode de paiement
                </label>
                <select
                  value={form.method}
                  onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                  Référence
                </label>
                <input
                  value={form.reference}
                  onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))}
                  placeholder="N° chèque, virement…"
                  className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">
                Notes
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 py-2 text-[13px]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <BillingButton variant="secondary" onClick={() => setShowModal(false)}>
                Annuler
              </BillingButton>
              <BillingButton loading={saving} disabled={!form.amount} onClick={handleSave}>
                Enregistrer
              </BillingButton>
            </div>
          </div>
      </BillingModal>
    </>
  );
}
