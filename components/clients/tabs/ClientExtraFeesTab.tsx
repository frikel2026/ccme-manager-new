"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ExtraFee {
  id: string;
  title: string;
  description: string;
  amount_ht: number;
  vat_rate: number;
  fee_date: string;
  invoice_status: string;
  invoice_id: string | null;
}

const FEE_PRESETS = [
  "Constitution de société",
  "Modification statutaire",
  "PV extraordinaire",
  "Assistance contrôle fiscal",
  "Attestation",
  "Régularisation comptable",
  "Conseil fiscal",
  "Audit ponctuel",
  "Déclaration spéciale",
  "Dossier juridique",
  "Déplacement",
  "Autre prestation",
];

export function ClientExtraFeesTab({ clientId, fees }: { clientId: number; fees: Array<Record<string, unknown>> }) {
  const router = useRouter();
  const [list, setList] = useState(fees as unknown as ExtraFee[]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", amount_ht: 0, vat_rate: 20, fee_date: new Date().toISOString().slice(0, 10) });
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!form.title || !form.amount_ht) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/billing/clients/extra-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId, ...form }),
      });
      const data = await res.json();
      if (data.ok) {
        setList([{ ...form, id: data.id, invoice_status: "not_invoiced", invoice_id: null } as ExtraFee, ...list]);
        setForm({ title: "", description: "", amount_ht: 0, vat_rate: 20, fee_date: new Date().toISOString().slice(0, 10) });
        setShowAdd(false);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(feeId: string) {
    if (!confirm("Supprimer ce frais ?")) return;
    await fetch(`/api/admin/billing/clients/extra-fees?id=${feeId}`, { method: "DELETE" });
    setList(list.filter((f) => f.id !== feeId));
  }

  const totalNotInvoiced = list
    .filter((f) => f.invoice_status === "not_invoiced")
    .reduce((sum, f) => sum + Number(f.amount_ht), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Frais extra / Prestations supplémentaires</h3>
          {totalNotInvoiced > 0 && (
            <p className="text-xs text-amber-600 mt-1">
              {totalNotInvoiced.toLocaleString()} MAD HT non facturés
            </p>
          )}
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="rounded-lg bg-[var(--ccme-primary)] px-3 py-1.5 text-xs font-medium text-white"
        >
          + Ajouter un frais
        </button>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Type de prestation</label>
              <select
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              >
                <option value="">— Choisir —</option>
                {FEE_PRESETS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Montant HT (MAD)</label>
              <input
                type="number"
                value={form.amount_ht}
                onChange={(e) => setForm({ ...form, amount_ht: Number(e.target.value) })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Détails de la prestation..."
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Date</label>
              <input
                type="date"
                value={form.fee_date}
                onChange={(e) => setForm({ ...form, fee_date: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleAdd} disabled={loading} className="rounded-lg bg-green-600 px-4 py-2 text-xs text-white">
              Enregistrer
            </button>
            <button onClick={() => setShowAdd(false)} className="rounded-lg border px-4 py-2 text-xs">
              Annuler
            </button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Prestation</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Montant HT</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Date</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Statut</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((fee) => (
              <tr key={fee.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-2.5">
                  <div className="font-medium">{fee.title}</div>
                  {fee.description && <div className="text-xs text-[var(--ccme-muted)]">{fee.description}</div>}
                </td>
                <td className="px-4 py-2.5">{Number(fee.amount_ht).toLocaleString()} MAD</td>
                <td className="px-4 py-2.5 text-xs">{fee.fee_date}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${
                    fee.invoice_status === "invoiced" ? "bg-green-100 text-green-700" :
                    fee.invoice_status === "cancelled" ? "bg-gray-100 text-gray-600" :
                    "bg-amber-100 text-amber-700"
                  }`}>
                    {fee.invoice_status === "invoiced" ? "Facturé" : fee.invoice_status === "cancelled" ? "Annulé" : "Non facturé"}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {fee.invoice_status === "not_invoiced" && (
                    <button onClick={() => handleDelete(fee.id)} className="text-xs text-red-600 hover:underline">
                      Supprimer
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[var(--ccme-muted)]">
                  Aucun frais extra enregistré
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
