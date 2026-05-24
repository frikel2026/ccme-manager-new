"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { ExtraFeeDraft } from "./index";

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

type Props = {
  drafts: ExtraFeeDraft[];
  onChange: (drafts: ExtraFeeDraft[]) => void;
};

export function ClientExtraFeesDraft({ drafts, onChange }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<ExtraFeeDraft>({
    title: "",
    description: "",
    amount_ht: 0,
    vat_rate: 20,
    fee_date: new Date().toISOString().slice(0, 10),
    recurring: false,
  });

  function addFee() {
    if (!form.title || !form.amount_ht) return;
    onChange([...drafts, form]);
    setForm({
      title: "",
      description: "",
      amount_ht: 0,
      vat_rate: 20,
      fee_date: new Date().toISOString().slice(0, 10),
      recurring: false,
    });
    setShowForm(false);
  }

  function removeFee(idx: number) {
    onChange(drafts.filter((_, i) => i !== idx));
  }

  const total = drafts.reduce((s, f) => s + Number(f.amount_ht || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Frais extra / Prestations supplémentaires</h3>
          {total > 0 && (
            <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">
              Total brouillon : <strong>{total.toLocaleString()} MAD HT</strong>
            </p>
          )}
        </div>
        <button type="button" onClick={() => setShowForm(!showForm)} className="btn-secondary text-[12px]">
          <Plus className="mr-1 inline h-3.5 w-3.5" /> Ajouter un frais
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Type de prestation</label>
              <select
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              >
                <option value="">— Choisir —</option>
                {FEE_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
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
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">TVA (%)</label>
              <input
                type="number"
                value={form.vat_rate}
                onChange={(e) => setForm({ ...form, vat_rate: Number(e.target.value) })}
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Description / note</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.recurring}
                onChange={(e) => setForm({ ...form, recurring: e.target.checked })}
              />
              Frais récurrent
            </label>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={addFee} className="btn-primary text-[12px]">Ajouter</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-[12px]">Annuler</button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Prestation</th>
              <th className="px-4 py-2.5 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Montant HT</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">TVA</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Date</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ccme-border)]">
            {drafts.map((d, i) => (
              <tr key={i}>
                <td className="px-4 py-2.5">
                  <div className="font-medium">{d.title}</div>
                  {d.description && <div className="text-[11px] text-[var(--ccme-muted)]">{d.description}</div>}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{Number(d.amount_ht).toLocaleString()} MAD</td>
                <td className="px-4 py-2.5">{d.vat_rate}%</td>
                <td className="px-4 py-2.5 text-[11px]">{d.fee_date}</td>
                <td className="px-4 py-2.5 text-[11px]">{d.recurring ? "Récurrent" : "Ponctuel"}</td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => removeFee(i)} className="text-red-600 hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {drafts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-[var(--ccme-muted)]">Aucun frais extra en brouillon</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
