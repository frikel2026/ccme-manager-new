"use client";

import { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import type { DbCatalogType } from "@/lib/compliance/formalities/catalog-db";
import { KANBAN_STATUSES, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/compliance/formalities/constants";
import type { ClientObligation } from "@/lib/compliance/types";

type Lookups = {
  staff: { id: string; name: string }[];
  clients: { id: string; name: string }[];
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  lookups: Lookups;
  initial?: ClientObligation | null;
  defaultClientId?: string;
};

const EMPTY = {
  obligation_code: "custom",
  title: "",
  subcategory_code: "",
  client_id: "",
  assigned_to: "",
  due_date: "",
  fiscal_period: "",
  status: "a_preparer",
  priority: "medium",
  notes: "",
};

export function FormalityFormModal({
  open,
  onClose,
  onSaved,
  lookups,
  initial,
  defaultClientId,
}: Props) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [catalogTypes, setCatalogTypes] = useState<DbCatalogType[]>([]);
  const isEdit = !!initial?.id;

  useEffect(() => {
    if (!open) return;
    void fetch("/api/admin/obligations-formalites/catalog?active_only=1")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) setCatalogTypes(d.catalog ?? []);
      });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        obligation_code: initial.obligationCode,
        title: initial.title,
        subcategory_code: initial.subcategory,
        client_id: initial.clientId ?? "",
        assigned_to: initial.assignedTo ?? "",
        due_date: initial.dueDate?.slice(0, 10) ?? "",
        fiscal_period: initial.fiscalPeriod ?? "",
        status: initial.status,
        priority: initial.priority,
        notes: initial.notes ?? "",
      });
    } else {
      setForm({ ...EMPTY, client_id: defaultClientId ?? "" });
    }
    setError("");
  }, [open, initial, defaultClientId]);

  if (!open) return null;

  function patch(p: Partial<typeof EMPTY>) {
    setForm((f) => ({ ...f, ...p }));
  }

  function onCodeChange(code: string) {
    const entry = catalogTypes.find((c) => c.code === code);
    patch({
      obligation_code: code,
      title: entry?.label ?? form.title,
      subcategory_code: entry?.subcategory_code ?? form.subcategory_code,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Titre obligatoire");
      return;
    }
    if (!form.client_id) {
      setError("Client obligatoire");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        obligation_code: form.obligation_code,
        title: form.title.trim(),
        subcategory_code: form.subcategory_code || null,
        client_id: form.client_id,
        assigned_to: form.assigned_to || null,
        due_date: form.due_date || null,
        fiscal_period: form.fiscal_period || null,
        status: form.status,
        priority: form.priority,
        notes: form.notes.trim() || null,
        source: "manual",
      };

      const res = await fetch(
        isEdit
          ? `/api/admin/obligations-formalites/${initial!.id}`
          : "/api/admin/obligations-formalites",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-[15px] font-semibold text-[var(--ccme-primary)]">
            {isEdit ? "Modifier l'obligation" : "Créer une obligation"}
          </h2>
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-[var(--ccme-surface)]">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Type (catalogue)</label>
            <select
              value={form.obligation_code}
              onChange={(e) => onCodeChange(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            >
              <option value="custom">Personnalisée</option>
              {catalogTypes.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Titre *</label>
            <input
              value={form.title}
              onChange={(e) => patch({ title: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Client *</label>
            <select
              value={form.client_id}
              onChange={(e) => patch({ client_id: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              required
            >
              <option value="">—</option>
              {lookups.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Échéance</label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => patch({ due_date: e.target.value })}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Période (YYYY-MM)</label>
              <input
                value={form.fiscal_period}
                onChange={(e) => patch({ fiscal_period: e.target.value })}
                placeholder="2026-05"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Statut</label>
              <select
                value={form.status}
                onChange={(e) => patch({ status: e.target.value })}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              >
                {KANBAN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Priorité</label>
              <select
                value={form.priority}
                onChange={(e) => patch({ priority: e.target.value })}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              >
                {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Collaborateur</label>
            <select
              value={form.assigned_to}
              onChange={(e) => patch({ assigned_to: e.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            >
              <option value="">Non assigné</option>
              {lookups.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--ccme-muted)]">Commentaires</label>
            <textarea
              value={form.notes}
              onChange={(e) => patch({ notes: e.target.value })}
              rows={3}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border px-4 py-2 text-sm">
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
            >
              <Save className="h-4 w-4" />
              {saving ? "Enregistrement…" : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
