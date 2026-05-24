"use client";

import { useState } from "react";

interface Props {
  clients: Array<Record<string, unknown>>;
  modeles: Array<Record<string, unknown>>;
  initialData?: Record<string, unknown>;
  onClose: () => void;
  onSaved: () => void;
}

const TYPE_OPTIONS = [
  { value: "comptabilite", label: "Tenue de comptabilité" },
  { value: "audit", label: "Révision comptable & audit" },
  { value: "fiscal", label: "Conseil fiscal et juridique" },
  { value: "paie", label: "Paie et déclarations sociales" },
  { value: "juridique", label: "Suivi juridique" },
  { value: "ponctuel", label: "Mission ponctuelle / ad hoc" },
];

export function MissionForm({ clients, modeles, initialData, onClose, onSaved }: Props) {
  const isEdit = !!initialData?.id;
  const [form, setForm] = useState({
    client_id: String(initialData?.client_id || ""),
    type_mission: String(initialData?.type_mission || "comptabilite"),
    modele_id: String(initialData?.modele_id || ""),
    date_debut: String(initialData?.date_debut || new Date().toISOString().split("T")[0]),
    date_fin: String(initialData?.date_fin || ""),
    tacite_reconduction: initialData?.tacite_reconduction !== false,
    montant_honoraires_ht: String(initialData?.montant_honoraires_ht || ""),
    tva_rate: String(initialData?.tva_rate || "20"),
    signataire_cabinet: String(initialData?.signataire_cabinet || ""),
    signataire_client: String(initialData?.signataire_client || ""),
    notes: String(initialData?.notes || ""),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function handleModeleChange(modeleId: string) {
    setForm((f) => ({ ...f, modele_id: modeleId }));
    const modele = modeles.find((m) => String(m.id) === modeleId) as Record<string, unknown> | undefined;
    if (modele) {
      setForm((f) => ({
        ...f,
        modele_id: modeleId,
        type_mission: String(modele.type_mission || f.type_mission),
        montant_honoraires_ht: modele.honoraires_defaut ? String(modele.honoraires_defaut) : f.montant_honoraires_ht,
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.client_id || !form.date_debut) {
      setError("Client et date de début obligatoires");
      return;
    }
    setSaving(true);
    setError("");

    const body: Record<string, unknown> = {
      ...form,
      client_id: Number(form.client_id),
      montant_honoraires_ht: form.montant_honoraires_ht ? Number(form.montant_honoraires_ht) : null,
      tva_rate: Number(form.tva_rate),
      modele_id: form.modele_id || null,
      date_fin: form.date_fin || null,
    };

    if (isEdit) body.id = initialData!.id;

    const res = await fetch("/api/admin/cabinet/missions", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    setSaving(false);
    if (!data.ok) {
      setError(data.error || "Erreur");
      return;
    }
    onSaved();
  }

  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-[var(--ccme-heading)]">
          {isEdit ? "Modifier la mission" : "Nouvelle lettre de mission"}
        </h3>
        <button onClick={onClose} className="text-[var(--ccme-muted)] hover:text-[var(--ccme-heading)]">
          &times;
        </button>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Client *</label>
            <select
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: e.target.value })}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              required
            >
              <option value="">Sélectionner un client</option>
              {clients.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {String(c.raison_sociale || c.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Modèle</label>
            <select
              value={form.modele_id}
              onChange={(e) => handleModeleChange(e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="">Sans modèle</option>
              {modeles.map((m) => (
                <option key={String(m.id)} value={String(m.id)}>
                  {String(m.nom)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Type de mission *</label>
            <select
              value={form.type_mission}
              onChange={(e) => setForm({ ...form, type_mission: e.target.value })}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              required
            >
              {TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Honoraires HT (MAD/mois)</label>
            <input
              type="number"
              step="0.01"
              value={form.montant_honoraires_ht}
              onChange={(e) => setForm({ ...form, montant_honoraires_ht: e.target.value })}
              placeholder="Ex: 2500.00"
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Date de début *</label>
            <input
              type="date"
              value={form.date_debut}
              onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Date de fin</label>
            <input
              type="date"
              value={form.date_fin}
              onChange={(e) => setForm({ ...form, date_fin: e.target.value })}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">TVA (%)</label>
            <input
              type="number"
              step="0.01"
              value={form.tva_rate}
              onChange={(e) => setForm({ ...form, tva_rate: e.target.value })}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="tacite"
              checked={form.tacite_reconduction}
              onChange={(e) => setForm({ ...form, tacite_reconduction: e.target.checked })}
              className="rounded"
            />
            <label htmlFor="tacite" className="text-sm">Tacite reconduction</label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Signataire cabinet</label>
            <input
              value={form.signataire_cabinet}
              onChange={(e) => setForm({ ...form, signataire_cabinet: e.target.value })}
              placeholder="Nom du représentant cabinet"
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Signataire client</label>
            <input
              value={form.signataire_client}
              onChange={(e) => setForm({ ...form, signataire_client: e.target.value })}
              placeholder="Nom du représentant client"
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Notes</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            rows={3}
            className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {saving ? "Enregistrement..." : isEdit ? "Mettre à jour" : "Créer la mission"}
          </button>
        </div>
      </form>
    </div>
  );
}
