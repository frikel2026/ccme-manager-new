"use client";

import { useState } from "react";
import { BillingDataTable, BillingRowActions } from "@/components/billing/BillingDataTable";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi, useBillingRefresh } from "@/lib/billing/client-api";

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  deposited: "Déposé",
  cashed: "Encaissé",
  rejected: "Rejeté",
  cancelled: "Annulé",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  deposited: "bg-blue-100 text-blue-800",
  cashed: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-800",
  cancelled: "bg-gray-100 text-gray-500",
};

export type ChequeLcnRow = {
  id: string;
  type: string;
  instrument: string;
  clientName: string;
  amount: number;
  dueDate: string;
  bank?: string | null;
  status: string;
};

type Props = { items: ChequeLcnRow[]; connected?: boolean };

export function ChequesLcnTable({ items, connected }: Props) {
  const refresh = useBillingRefresh();
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    direction: "incoming",
    instrument_type: "cheque",
    amount: "",
    due_date: "",
    bank: "",
    reference: "",
  });

  async function handleSave() {
    if (!connected || !form.amount || !form.due_date) return;
    setSaving(true);
    await billingApi("/api/admin/billing/cheques-lcn", {
      method: "POST",
      body: JSON.stringify({
        direction: form.direction,
        instrument_type: form.instrument_type,
        amount: Number(form.amount),
        due_date: form.due_date,
        bank: form.bank || null,
        reference: form.reference || null,
      }),
    });
    setSaving(false);
    setShowModal(false);
    setForm({ direction: "incoming", instrument_type: "cheque", amount: "", due_date: "", bank: "", reference: "" });
    refresh();
  }

  async function updateStatus(id: string, status: string) {
    if (!connected) return;
    await billingApi("/api/admin/billing/cheques-lcn", {
      method: "PATCH",
      body: JSON.stringify({ id, status }),
    });
    refresh();
  }

  async function handleDelete(id: string) {
    if (!connected) return;
    await billingApi(`/api/admin/billing/cheques-lcn?id=${id}`, { method: "DELETE" });
    refresh();
  }

  return (
    <>
      <BillingDataTable
        data={items}
        searchFields={["clientName", "bank", "instrument", "type", "status"]}
        emptyTitle="Aucun chèque ou LCN"
        emptyDescription="Suivez les effets de commerce et leurs échéances."
        emptyActionLabel={connected ? "Enregistrer" : undefined}
        onEmptyAction={connected ? () => setShowModal(true) : undefined}
        actions={
          <BillingButton disabled={!connected} onClick={() => setShowModal(true)}>
            + Enregistrer
          </BillingButton>
        }
        columns={[
          { key: "type", header: "Sens", render: (r) => (r.type === "incoming" ? "Reçu" : "Émis") },
          { key: "instrument", header: "Type", render: (r) => (r.instrument === "cheque" ? "Chèque" : "LCN") },
          { key: "client", header: "Tiers", sortValue: (r) => r.clientName, render: (r) => r.clientName },
          { key: "amount", header: "Montant", sortValue: (r) => r.amount, render: (r) => <span className="tabular-nums font-medium">{r.amount.toLocaleString("fr-MA")} MAD</span> },
          { key: "due", header: "Échéance", sortValue: (r) => r.dueDate, render: (r) => r.dueDate },
          { key: "bank", header: "Banque", render: (r) => r.bank ?? "—" },
          {
            key: "status",
            header: "Statut",
            render: (r) => (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_COLORS[r.status] ?? "bg-slate-100"}`}>
                {STATUS_LABELS[r.status] ?? r.status}
              </span>
            ),
          },
          {
            key: "actions",
            header: "",
            render: (r) => (
              <BillingRowActions>
                {r.status === "pending" && (
                  <button type="button" className="block w-full px-3 py-2 text-left text-[12px] hover:bg-[var(--billing-hover)]" onClick={() => updateStatus(r.id, "deposited")}>
                    Marquer déposé
                  </button>
                )}
                {r.status === "deposited" && (
                  <button type="button" className="block w-full px-3 py-2 text-left text-[12px] text-emerald-700 hover:bg-emerald-50" onClick={() => updateStatus(r.id, "cashed")}>
                    Marquer encaissé
                  </button>
                )}
                {(r.status === "pending" || r.status === "deposited") && (
                  <button type="button" className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50" onClick={() => updateStatus(r.id, "rejected")}>
                    Marquer rejeté
                  </button>
                )}
                <button type="button" className="block w-full px-3 py-2 text-left text-[12px] text-red-600 hover:bg-red-50" onClick={() => handleDelete(r.id)}>
                  Supprimer
                </button>
              </BillingRowActions>
            ),
          },
        ]}
      />

      <BillingModal open={showModal} title="Enregistrer chèque / LCN" onClose={() => setShowModal(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Sens</label>
              <select value={form.direction} onChange={(e) => setForm((f) => ({ ...f, direction: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]">
                <option value="incoming">Reçu (client)</option>
                <option value="outgoing">Émis (fournisseur)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Instrument</label>
              <select value={form.instrument_type} onChange={(e) => setForm((f) => ({ ...f, instrument_type: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]">
                <option value="cheque">Chèque</option>
                <option value="lcn">LCN</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Montant (MAD)</label>
              <input type="number" min={0} step={0.01} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Échéance</label>
              <input type="date" value={form.due_date} onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))} className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Banque</label>
              <input value={form.bank} onChange={(e) => setForm((f) => ({ ...f, bank: e.target.value }))} placeholder="Nom de la banque" className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-[var(--billing-text-muted)]">Référence</label>
              <input value={form.reference} onChange={(e) => setForm((f) => ({ ...f, reference: e.target.value }))} placeholder="N° du chèque" className="h-10 w-full rounded-lg border border-[var(--billing-border)] bg-white px-3 text-[13px]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <BillingButton variant="secondary" onClick={() => setShowModal(false)}>Annuler</BillingButton>
            <BillingButton loading={saving} disabled={!form.amount || !form.due_date} onClick={handleSave}>Enregistrer</BillingButton>
          </div>
        </div>
      </BillingModal>
    </>
  );
}
