"use client";

import { useEffect, useState } from "react";
import { X, Save } from "lucide-react";
import { HR_TASK_TYPES } from "@/lib/hr/tasks/constants";
import { HR_TASK_PRIORITIES, HR_TASK_STATUSES } from "@/lib/hr/types";
import { HR_TASK_STATUS_LABELS } from "@/lib/hr/constants";
import { HR_PRIORITY_LABELS } from "@/lib/hr/tasks/constants";
import type { HrTaskLookups } from "@/lib/hr/tasks/types";
import type { HrTaskRow } from "@/lib/hr/tasks/types";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  lookups: HrTaskLookups;
  initial?: HrTaskRow | null;
};

const EMPTY = {
  title: "",
  description: "",
  task_type: "internal",
  status: "todo",
  priority: "medium",
  assigned_to: "",
  client_id: "",
  dossier_id: "",
  obligation_id: "",
  due_date: "",
  start_date: "",
  estimated_minutes: "0",
};

export function TaskFormModal({ open, onClose, onSaved, lookups, initial }: Props) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!initial?.id;

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setForm({
        title: initial.title,
        description: initial.description ?? "",
        task_type: initial.task_type,
        status: initial.status,
        priority: initial.priority,
        assigned_to: initial.assigned_to ?? "",
        client_id: initial.client_id ?? "",
        dossier_id: initial.dossier_id ?? "",
        obligation_id: initial.obligation_id ?? "",
        due_date: initial.due_date ?? "",
        start_date: initial.start_date ?? "",
        estimated_minutes: String(initial.estimated_minutes ?? 0),
      });
    } else {
      setForm(EMPTY);
    }
    setError("");
  }, [open, initial]);

  if (!open) return null;

  function patch(p: Partial<typeof EMPTY>) {
    setForm((f) => ({ ...f, ...p }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Titre obligatoire");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        task_type: form.task_type,
        status: form.status,
        priority: form.priority,
        assigned_to: form.assigned_to || null,
        client_id: form.client_id || null,
        dossier_id: form.dossier_id || null,
        obligation_id: form.obligation_id || null,
        due_date: form.due_date || null,
        start_date: form.start_date || null,
        estimated_minutes: Number(form.estimated_minutes) || 0,
      };

      const res = await fetch(
        isEdit ? `/api/admin/hr/tasks/${initial!.id}` : "/api/admin/hr/tasks",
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
      setForm(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} aria-hidden />
      <form
        onSubmit={handleSubmit}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--ccme-border)] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-[var(--ccme-primary)]">
            {isEdit ? "Modifier la tâche" : "Nouvelle tâche"}
          </h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 hover:bg-[var(--ccme-surface)]">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-4 grid gap-3">
          <label className="block text-sm">
            <span className="font-medium">Titre *</span>
            <input
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              value={form.title}
              onChange={(e) => patch({ title: e.target.value })}
              required
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium">Description</span>
            <textarea
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              rows={3}
              value={form.description}
              onChange={(e) => patch({ description: e.target.value })}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium">Type</span>
              <select
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                value={form.task_type}
                onChange={(e) => patch({ task_type: e.target.value })}
              >
                {HR_TASK_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="font-medium">Priorité</span>
              <select
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                value={form.priority}
                onChange={(e) => patch({ priority: e.target.value })}
              >
                {HR_TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {HR_PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {isEdit && (
            <label className="block text-sm">
              <span className="font-medium">Statut</span>
              <select
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                value={form.status}
                onChange={(e) => patch({ status: e.target.value })}
              >
                {HR_TASK_STATUSES.filter((s) => s !== "archived").map((s) => (
                  <option key={s} value={s}>
                    {HR_TASK_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block text-sm">
            <span className="font-medium">Assigné à</span>
            <select
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              value={form.assigned_to}
              onChange={(e) => patch({ assigned_to: e.target.value })}
            >
              <option value="">— Non assigné —</option>
              {lookups.staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium">Client</span>
            <select
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              value={form.client_id}
              onChange={(e) => patch({ client_id: e.target.value })}
            >
              <option value="">— Aucun —</option>
              {lookups.clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium">Date début</span>
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                value={form.start_date}
                onChange={(e) => patch({ start_date: e.target.value })}
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium">Échéance</span>
              <input
                type="date"
                className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                value={form.due_date}
                onChange={(e) => patch({ due_date: e.target.value })}
              />
            </label>
          </div>
          <label className="block text-sm">
            <span className="font-medium">Durée estimée (minutes)</span>
            <input
              type="number"
              min={0}
              className="mt-1 w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              value={form.estimated_minutes}
              onChange={(e) => patch({ estimated_minutes: e.target.value })}
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">
            Annuler
          </button>
          <button type="submit" disabled={saving} className="btn-primary inline-flex items-center gap-2">
            <Save className="h-4 w-4" />
            {saving ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </div>
  );
}
