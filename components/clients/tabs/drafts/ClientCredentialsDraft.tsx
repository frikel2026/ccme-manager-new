"use client";

import { useState } from "react";
import { Plus, Trash2, Lock } from "lucide-react";
import type { CredentialDraft } from "./index";

const PLATFORM_PRESETS = [
  "DGI — SIMPL",
  "DAMANCOM — CNSS",
  "ANAPEC",
  "AMO — Portail employeur",
  "Office des Changes",
  "OMPIC",
  "Autres accès",
];

type Props = {
  drafts: CredentialDraft[];
  onChange: (drafts: CredentialDraft[]) => void;
};

export function ClientCredentialsDraft({ drafts, onChange }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CredentialDraft>({
    plateforme: "",
    type_acces: "utilisateur",
    login: "",
    password: "",
    url: "",
    notes: "",
  });

  function addCredential() {
    if (!form.plateforme || !form.login) return;
    onChange([...drafts, form]);
    setForm({ plateforme: "", type_acces: "utilisateur", login: "", password: "", url: "", notes: "" });
    setShowForm(false);
  }

  function removeCredential(idx: number) {
    onChange(drafts.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Accès portails administratifs</h3>
          <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">
            <Lock className="mr-1 inline h-3 w-3" />
            Les mots de passe seront chiffrés (AES-256) lors de l&apos;enregistrement après création.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(!showForm)}
          className="btn-secondary text-[12px]"
        >
          <Plus className="mr-1 inline h-3.5 w-3.5" /> Ajouter un accès
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Plateforme</label>
              <select
                value={form.plateforme}
                onChange={(e) => setForm({ ...form, plateforme: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              >
                <option value="">— Choisir —</option>
                {PLATFORM_PRESETS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Type d&apos;accès</label>
              <select
                value={form.type_acces || "utilisateur"}
                onChange={(e) => setForm({ ...form, type_acces: e.target.value as "utilisateur" | "admin" })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              >
                <option value="utilisateur">Utilisateur</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Login</label>
              <input
                value={form.login}
                onChange={(e) => setForm({ ...form, login: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Mot de passe</label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Chiffré après enregistrement"
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-[var(--ccme-muted)]">URL du portail (optionnel)</label>
              <input
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" onClick={addCredential} className="btn-primary text-[12px]">Ajouter</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-[12px]">Annuler</button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Plateforme</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Login</th>
              <th className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Mot de passe</th>
              <th className="px-4 py-2.5"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--ccme-border)]">
            {drafts.map((d, i) => (
              <tr key={i}>
                <td className="px-4 py-2.5 font-medium">{d.plateforme}</td>
                <td className="px-4 py-2.5 capitalize text-[var(--ccme-muted)]">{d.type_acces || "—"}</td>
                <td className="px-4 py-2.5 font-mono text-[12px]">{d.login}</td>
                <td className="px-4 py-2.5 font-mono text-[12px] text-[var(--ccme-muted)]">{d.password ? "••••••••" : "—"}</td>
                <td className="px-4 py-2.5 text-right">
                  <button type="button" onClick={() => removeCredential(i)} className="text-red-600 hover:text-red-700">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {drafts.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-[var(--ccme-muted)]">Aucun accès configuré pour ce client</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
