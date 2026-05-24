"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";
import { BILLING_BASE, PAYMENT_METHOD_LABELS } from "@/lib/billing/constants";
import type { BillingInvoice, PaymentMethod } from "@/lib/billing/types";
import { PAYMENT_METHODS } from "@/lib/billing/types";

type ReceiptRow = {
  id: string;
  receipt_number: string;
  payment_date: string;
  payment_method: string;
  amount_paid: number;
  remaining_amount: number;
  payment_reference: string | null;
  clients: { name: string } | null;
  invoices: { number: string } | null;
};

type Props = {
  receipts: Array<Record<string, unknown>>;
  invoices: BillingInvoice[];
  connected?: boolean;
};

export function RecusTable({ receipts, invoices, connected }: Props) {
  const refresh = useBillingRefresh();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    invoice_id: "",
    amount_paid: "",
    payment_method: "bank_transfer",
    payment_reference: "",
    payment_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const unpaidInvoices = invoices.filter(
    (i) => i.status !== "paid" && i.status !== "cancelled" && i.documentType !== "credit_note"
  );

  const mapped: ReceiptRow[] = receipts.map((r) => ({
    id: String(r.id),
    receipt_number: String(r.receipt_number),
    payment_date: String(r.payment_date),
    payment_method: String(r.payment_method),
    amount_paid: Number(r.amount_paid),
    remaining_amount: Number(r.remaining_amount ?? 0),
    payment_reference: r.payment_reference as string | null,
    clients: r.clients as { name: string } | null,
    invoices: r.invoices as { number: string } | null,
  }));

  async function handleSave() {
    if (!connected || !form.amount_paid) return;
    setSaving(true);

    const inv = unpaidInvoices.find((i) => i.id === form.invoice_id);

    await billingApi("/api/admin/billing/receipts", {
      method: "POST",
      body: JSON.stringify({
        invoice_id: form.invoice_id || null,
        client_id: null,
        amount_paid: Number(form.amount_paid),
        payment_method: form.payment_method,
        payment_reference: form.payment_reference || null,
        payment_date: form.payment_date,
        notes: form.notes || null,
      }),
    });

    setSaving(false);
    setShowModal(false);
    setForm({ invoice_id: "", amount_paid: "", payment_method: "bank_transfer", payment_reference: "", payment_date: new Date().toISOString().slice(0, 10), notes: "" });
    refresh();
  }

  return (
    <>
      <BillingDataTable
        data={mapped}
        searchFields={["receipt_number", "payment_method", "payment_reference"]}
        emptyTitle="Aucun reçu de paiement"
        emptyDescription="Créez un reçu de paiement après encaissement d'une facture."
        emptyActionLabel={connected ? "Créer un reçu" : undefined}
        onEmptyAction={connected ? () => setShowModal(true) : undefined}
        actions={
          <BillingButton disabled={!connected} onClick={() => setShowModal(true)}>
            + Reçu de paiement
          </BillingButton>
        }
        columns={[
          {
            key: "number",
            header: "N° Reçu",
            sortValue: (r) => r.receipt_number,
            render: (r) => <span className="font-semibold text-[var(--billing-navy)]">{r.receipt_number}</span>,
          },
          { key: "client", header: "Client", render: (r) => r.clients?.name ?? "—" },
          { key: "invoice", header: "Facture", render: (r) => r.invoices?.number ?? "—" },
          { key: "date", header: "Date", sortValue: (r) => r.payment_date, render: (r) => r.payment_date },
          {
            key: "amount",
            header: "Montant",
            sortValue: (r) => r.amount_paid,
            render: (r) => <span className="tabular-nums font-medium text-emerald-700">{r.amount_paid.toLocaleString("fr-MA")} MAD</span>,
          },
          {
            key: "method",
            header: "Mode",
            render: (r) => PAYMENT_METHOD_LABELS[r.payment_method as PaymentMethod] ?? r.payment_method,
          },
          { key: "ref", header: "Réf.", render: (r) => r.payment_reference ?? "—" },
          {
            key: "remaining",
            header: "Solde",
            render: (r) => (
              <span className={`tabular-nums font-medium ${r.remaining_amount <= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {r.remaining_amount <= 0 ? "Soldé" : `${r.remaining_amount.toLocaleString("fr-MA")} MAD`}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <BillingRowActions>
                <Link
                  href={`${BILLING_BASE}/documents/${r.id}?type=receipt`}
                  className="flex items-center gap-2 px-3 py-2 text-[12px] font-medium text-[var(--billing-navy)] hover:bg-[var(--billing-hover)]"
                >
                  <Eye className="h-3.5 w-3.5" /> Aperçu / Imprimer
                </Link>
              </BillingRowActions>
            ),
          },
        ]}
      />

      <BillingModal open={showModal} title="Nouveau reçu de paiement" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Facture associée</label>
            <select
              value={form.invoice_id}
              onChange={(e) => {
                const inv = unpaidInvoices.find((i) => i.id === e.target.value);
                setForm((f) => ({ ...f, invoice_id: e.target.value, amount_paid: inv ? String(inv.total - inv.paidAmount) : f.amount_paid }));
              }}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]"
            >
              <option value="">— Paiement libre —</option>
              {unpaidInvoices.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.number} — {inv.clientName ?? "Client"} — Solde: {(inv.total - inv.paidAmount).toLocaleString("fr-MA")} MAD
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Montant (MAD)</label>
              <input type="number" min={0} step={0.01} value={form.amount_paid} onChange={(e) => setForm((f) => ({ ...f, amount_paid: e.target.value }))} className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Date</label>
              <input type="date" value={form.payment_date} onChange={(e) => setForm((f) => ({ ...f, payment_date: e.target.value }))} className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Mode de paiement</label>
              <select value={form.payment_method} onChange={(e) => setForm((f) => ({ ...f, payment_method: e.target.value }))} className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]">
                {PAYMENT_METHODS.map((m) => (<option key={m} value={m}>{PAYMENT_METHOD_LABELS[m]}</option>))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Référence</label>
              <input value={form.payment_reference} onChange={(e) => setForm((f) => ({ ...f, payment_reference: e.target.value }))} placeholder="N° chèque, virement…" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Notes</label>
            <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-[13px]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <BillingButton variant="secondary" onClick={() => setShowModal(false)}>Annuler</BillingButton>
            <BillingButton loading={saving} disabled={!form.amount_paid} onClick={handleSave}>
              Générer le reçu
            </BillingButton>
          </div>
        </div>
      </BillingModal>
    </>
  );
}
