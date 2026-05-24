"use client";

import { useState } from "react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";

export type ExpenseRow = {
  id: string;
  supplier?: string | null;
  category: string;
  amount: number;
  vatDeductible: number;
  status: string;
  date: string;
};

type Props = { expenses: ExpenseRow[]; connected?: boolean };

export function AchatsDepensesTable({ expenses, connected }: Props) {
  const refresh = useBillingRefresh();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    supplier_name: "",
    expense_type: "expense",
    amount_ht: "",
    vat_amount: "",
    issue_date: new Date().toISOString().slice(0, 10),
    vat_deductible: true,
    payment_status: "unpaid",
  });

  async function handleSave() {
    if (!connected || !form.amount_ht) return;
    setSaving(true);
    const ht = Number(form.amount_ht);
    const vat = form.vat_amount ? Number(form.vat_amount) : ht * 0.2;
    await billingApi("/api/admin/billing/expenses", {
      method: "POST",
      body: JSON.stringify({
        supplier_name: form.supplier_name || null,
        expense_type: form.expense_type,
        amount_ht: ht,
        vat_amount: vat,
        amount_ttc: ht + vat,
        issue_date: form.issue_date,
        vat_deductible: form.vat_deductible,
        payment_status: form.payment_status,
      }),
    });
    setSaving(false);
    setShowModal(false);
    setForm({ supplier_name: "", expense_type: "expense", amount_ht: "", vat_amount: "", issue_date: new Date().toISOString().slice(0, 10), vat_deductible: true, payment_status: "unpaid" });
    refresh();
  }

  async function handleDelete(id: string) {
    if (!connected) return;
    await billingApi(`/api/admin/billing/expenses?id=${id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <>
      <BillingDataTable
        data={expenses}
        searchFields={["supplier", "category", "status", "amount"]}
        emptyTitle="Aucune dépense"
        emptyDescription="Enregistrez vos achats et charges pour le suivi TVA déductible."
        emptyActionLabel={connected ? "Ajouter une dépense" : undefined}
        onEmptyAction={connected ? () => setShowModal(true) : undefined}
        actions={
          <div className="flex flex-wrap gap-2">
            <BillingButton disabled={!connected} onClick={() => setShowModal(true)}>+ Dépense</BillingButton>
            <BillingButton variant="secondary" disabled={!connected} onClick={() => { setForm((f) => ({ ...f, expense_type: "supplier_invoice" })); setShowModal(true); }}>
              Facture fournisseur
            </BillingButton>
          </div>
        }
        columns={[
          { key: "supplier", header: "Fournisseur", sortValue: (e) => e.supplier ?? "", render: (e) => e.supplier ?? "—" },
          { key: "cat", header: "Catégorie", render: (e) => e.category === "supplier_invoice" ? "Fournisseur" : "Dépense" },
          { key: "date", header: "Date", sortValue: (e) => e.date, render: (e) => e.date },
          { key: "amount", header: "TTC", sortValue: (e) => e.amount, render: (e) => <span className="tabular-nums font-medium">{e.amount.toLocaleString("fr-MA")} MAD</span> },
          { key: "vat", header: "TVA déd.", render: (e) => <span className="tabular-nums">{e.vatDeductible.toLocaleString("fr-MA")} MAD</span> },
          {
            key: "status",
            header: "Paiement",
            render: (e) => (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                e.status === "paid" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
              }`}>
                {e.status === "paid" ? "Payé" : "Impayé"}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            render: (e) => (
              <BillingRowActions>
                <button type="button" className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50" disabled={!connected} onClick={() => handleDelete(e.id)}>
                  Supprimer
                </button>
              </BillingRowActions>
            ),
          },
        ]}
      />

      <BillingModal open={showModal} title="Nouvelle dépense" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Fournisseur</label>
              <input value={form.supplier_name} onChange={(e) => setForm((f) => ({ ...f, supplier_name: e.target.value }))} placeholder="Nom du fournisseur" className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Type</label>
              <select value={form.expense_type} onChange={(e) => setForm((f) => ({ ...f, expense_type: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]">
                <option value="expense">Dépense</option>
                <option value="supplier_invoice">Facture fournisseur</option>
                <option value="rent">Loyer</option>
                <option value="utilities">Charges</option>
                <option value="transport">Transport</option>
                <option value="other">Autre</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Montant HT</label>
              <input type="number" min={0} step={0.01} value={form.amount_ht} onChange={(e) => setForm((f) => ({ ...f, amount_ht: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">TVA</label>
              <input type="number" min={0} step={0.01} value={form.vat_amount} onChange={(e) => setForm((f) => ({ ...f, vat_amount: e.target.value }))} placeholder="Auto 20%" className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Date</label>
              <input type="date" value={form.issue_date} onChange={(e) => setForm((f) => ({ ...f, issue_date: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 text-[12px]">
              <input type="checkbox" checked={form.vat_deductible} onChange={(e) => setForm((f) => ({ ...f, vat_deductible: e.target.checked }))} className="h-4 w-4 rounded border-gray-300" />
              TVA déductible
            </label>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Statut</label>
              <select value={form.payment_status} onChange={(e) => setForm((f) => ({ ...f, payment_status: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]">
                <option value="unpaid">Impayé</option>
                <option value="paid">Payé</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <BillingButton variant="secondary" onClick={() => setShowModal(false)}>Annuler</BillingButton>
            <BillingButton loading={saving} disabled={!form.amount_ht} onClick={handleSave}>Enregistrer</BillingButton>
          </div>
        </div>
      </BillingModal>
    </>
  );
}
