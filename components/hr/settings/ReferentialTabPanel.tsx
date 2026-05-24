"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import type { ReferentialConfig } from "@/lib/hr/referentials/config";
import { cn } from "@/lib/utils";

type Row = Record<string, unknown>;

type Props = {
  config: ReferentialConfig;
  canManage: boolean;
  lookup?: Record<string, { value: string; label: string }[]>;
};

const EMPTY_FORM: Record<string, string> = {};

export function ReferentialTabPanel({ config, canManage, lookup = {} }: Props) {
  const [items, setItems] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Record<string, string>>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/hr/referentials/${config.id}?search=${encodeURIComponent(search)}`);
    const data = await res.json();
    if (data.ok) setItems(data.items ?? []);
    setLoading(false);
  }, [config.id, search]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await load();
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((row) => {
      const code = String(row[config.codeKey] ?? "").toLowerCase();
      const name = String(row[config.nameKey] ?? "").toLowerCase();
      return code.includes(q) || name.includes(q);
    });
  }, [items, search, config]);

  function openCreate() {
    const init: Record<string, string> = { is_active: "true", sort_order: "0" };
    for (const f of config.fields) {
      if (init[f.key] === undefined) init[f.key] = "";
    }
    setEditing(null);
    setForm(init);
    setError("");
    setModalOpen(true);
  }

  function openEdit(row: Row) {
    const init: Record<string, string> = {};
    for (const f of config.fields) {
      const v = row[f.key];
      if (f.type === "boolean") init[f.key] = v === true ? "true" : "false";
      else init[f.key] = v == null ? "" : String(v);
    }
    setEditing(row);
    setForm(init);
    setError("");
    setModalOpen(true);
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    const body: Record<string, unknown> = { ...form };
    for (const f of config.fields) {
      if (f.type === "boolean") body[f.key] = form[f.key] === "true";
      if (f.type === "number" && form[f.key] !== "") body[f.key] = Number(form[f.key]);
      if (f.type === "date" && form[f.key] === "") body[f.key] = null;
    }

    try {
      if (editing?.id) {
        const res = await fetch(`/api/admin/hr/referentials/${config.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...body, id: editing.id }),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error);
      } else {
        const res = await fetch(`/api/admin/hr/referentials/${config.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error);
      }
      setModalOpen(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row: Row) {
    const label = String(row[config.nameKey] ?? row[config.codeKey] ?? "");
    if (!confirm(`Supprimer « ${label} » ?`)) return;
    await fetch(`/api/admin/hr/referentials/${config.id}?id=${row.id}`, { method: "DELETE" });
    await load();
  }

  async function toggleActive(row: Row) {
    await fetch(`/api/admin/hr/referentials/${config.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, is_active: !row.is_active }),
    });
    await load();
  }

  function resolveLabel(row: Row, key: string): string {
    const val = row[key];
    if (val == null) return "—";
    if (key.endsWith("_id") && typeof val === "string") {
      for (const opts of Object.values(lookup)) {
        const hit = opts.find((o) => o.value === val);
        if (hit) return hit.label;
      }
    }
    if (typeof val === "boolean") return val ? "Oui" : "Non";
    return String(val);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Rechercher dans ${config.label.toLowerCase()}…`}
            className="w-full rounded-lg border border-[var(--ccme-border)] py-2 pl-9 pr-3 text-sm"
          />
        </div>
        {canManage && (
          <button type="button" onClick={openCreate} className="btn-primary text-sm">
            <Plus className="mr-1 inline h-4 w-4" />
            Ajouter
          </button>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-[var(--ccme-muted)]">Chargement…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50 py-16 text-center">
          <p className="text-sm font-medium text-[var(--ccme-primary)]">Aucun élément</p>
          <p className="mt-1 text-xs text-[var(--ccme-muted)]">
            Ajoutez votre premier référentiel {config.label.toLowerCase()}.
          </p>
          {canManage && (
            <button type="button" onClick={openCreate} className="btn-primary mt-4 text-sm">
              Ajouter
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
              <tr>
                {config.listColumns.map((c) => (
                  <th key={c.key} className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
                    {c.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Statut</th>
                <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Ordre</th>
                {canManage && <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ccme-border)]">
              {filtered.map((row) => (
                <tr key={String(row.id)} className="hover:bg-[var(--ccme-surface)]/40">
                  {config.listColumns.map((c) => (
                    <td key={c.key} className="px-4 py-3">{resolveLabel(row, c.key)}</td>
                  ))}
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={!canManage}
                      onClick={() => toggleActive(row)}
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-medium",
                        row.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {row.is_active ? "Actif" : "Inactif"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[var(--ccme-muted)]">
                    {row.sort_order != null ? String(row.sort_order) : "0"}
                  </td>
                  {canManage && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => openEdit(row)} className="rounded p-1.5 hover:bg-[var(--ccme-surface)]" title="Modifier">
                          <Pencil className="h-4 w-4 text-[var(--ccme-muted)]" />
                        </button>
                        <button type="button" onClick={() => handleDelete(row)} className="rounded p-1.5 hover:bg-red-50" title="Supprimer">
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[var(--ccme-border)] bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-[var(--ccme-primary)]">
              {editing ? "Modifier" : "Ajouter"} — {config.label}
            </h3>
            <div className="mt-4 grid gap-3">
              {config.fields.map((f) => (
                <label key={f.key} className="block text-sm">
                  <span className="mb-1 block font-medium">{f.label}{f.required ? " *" : ""}</span>
                  {f.type === "boolean" ? (
                    <input
                      type="checkbox"
                      checked={form[f.key] === "true"}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.checked ? "true" : "false" })}
                      className="h-4 w-4"
                    />
                  ) : f.type === "textarea" ? (
                    <textarea
                      value={form[f.key] ?? ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      rows={2}
                      className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
                    />
                  ) : f.type === "select" && f.options ? (
                    <select
                      value={form[f.key] ?? ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
                    >
                      <option value="">—</option>
                      {f.options.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : f.selectFrom && lookup[f.selectFrom] ? (
                    <select
                      value={form[f.key] ?? ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
                    >
                      <option value="">—</option>
                      {lookup[f.selectFrom].map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                      value={form[f.key] ?? ""}
                      onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                      className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
                    />
                  )}
                </label>
              ))}
            </div>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <div className="mt-6 flex gap-2">
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary flex-1">
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
