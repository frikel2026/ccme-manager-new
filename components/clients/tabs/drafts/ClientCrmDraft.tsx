"use client";

import type { CrmDraft } from "./index";

type Props = {
  draft: CrmDraft;
  onChange: (draft: CrmDraft) => void;
};

export function ClientCrmDraft({ draft, onChange }: Props) {
  function update<K extends keyof CrmDraft>(key: K, value: CrmDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5">
        <h3 className="mb-4 text-[14px] font-semibold text-[var(--ccme-primary)]">Notes & suivi commercial</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Statut relation client</label>
            <select
              value={draft.relation_status}
              onChange={(e) => update("relation_status", e.target.value as CrmDraft["relation_status"])}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="prospect">Prospect</option>
              <option value="actif">Actif</option>
              <option value="fidele">Fidèle</option>
              <option value="a_relancer">À relancer</option>
              <option value="perdu">Perdu</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Responsable du suivi</label>
            <input
              value={draft.responsible}
              onChange={(e) => update("responsible", e.target.value)}
              placeholder="Nom du collaborateur"
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Prochain rappel</label>
            <input
              type="date"
              value={draft.next_reminder_date}
              onChange={(e) => update("next_reminder_date", e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Action initiale (créée comme activité CRM)</label>
            <input
              value={draft.initial_activity}
              onChange={(e) => update("initial_activity", e.target.value)}
              placeholder="Ex : Premier contact, RDV, devis envoyé..."
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs text-[var(--ccme-muted)]">Notes internes</label>
            <textarea
              value={draft.notes}
              onChange={(e) => update("notes", e.target.value)}
              rows={5}
              placeholder="Contexte du client, points d'attention, informations utiles..."
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
