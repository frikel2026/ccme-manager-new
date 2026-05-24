"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, RefreshCw } from "lucide-react";
import { CATEGORY_LABELS, PRIORITY_LABELS } from "@/lib/compliance/constants";
import type { ComplianceCategory } from "@/lib/compliance/types";
import type { DbCatalogType } from "@/lib/compliance/formalities/catalog-db";
import { cn } from "@/lib/utils";

type CategoryRow = {
  code: string;
  label: string;
  label_fr: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
};

type SubcategoryRow = {
  code: string;
  category_code: string;
  label: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
};

type Tab = "catalog" | "categories" | "subcategories";

const FREQ_LABELS: Record<string, string> = {
  monthly: "Mensuelle",
  quarterly: "Trimestrielle",
  annual: "Annuelle",
  one_off: "Ponctuelle",
  weekly: "Hebdomadaire",
};

export function CatalogConfigClient() {
  const [tab, setTab] = useState<Tab>("catalog");
  const [catalog, setCatalog] = useState<DbCatalogType[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [subcategories, setSubcategories] = useState<SubcategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [modal, setModal] = useState<"catalog" | "category" | "subcategory" | null>(null);
  const [editCatalog, setEditCatalog] = useState<Partial<DbCatalogType> | null>(null);
  const [editCategory, setEditCategory] = useState<Partial<CategoryRow> | null>(null);
  const [editSubcategory, setEditSubcategory] = useState<Partial<SubcategoryRow> | null>(null);

  const subByCode = useMemo(
    () => Object.fromEntries(subcategories.map((s) => [s.code, s])),
    [subcategories]
  );

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/obligations-formalites/catalog?full=1");
    const data = await res.json();
    if (data.ok) {
      setCatalog(data.catalog ?? []);
      setCategories(data.categories ?? []);
      setSubcategories(data.subcategories ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((r) => {
      const catLabel =
        CATEGORY_LABELS[r.category as ComplianceCategory] ?? r.category;
      const subLabel = subByCode[r.subcategory_code ?? ""]?.label ?? r.subcategory_code ?? "";
      return (
        r.code.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q) ||
        subLabel.toLowerCase().includes(q) ||
        (r.frequency ?? "").toLowerCase().includes(q) ||
        (r.default_priority ?? "").toLowerCase().includes(q)
      );
    });
  }, [catalog, filter, subByCode]);

  async function patchCatalog(code: string, patch: Record<string, unknown>) {
    setSaving(code);
    await fetch("/api/admin/obligations-formalites/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, ...patch }),
    });
    await load();
    setSaving(null);
  }

  async function saveCatalogForm(e: React.FormEvent) {
    e.preventDefault();
    if (!editCatalog?.code || !editCatalog.label || !editCatalog.category) return;
    setSaving("form");
    await fetch("/api/admin/obligations-formalites/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...editCatalog,
        periodicity: editCatalog.frequency ?? editCatalog.periodicity ?? "one_off",
      }),
    });
    setModal(null);
    setEditCatalog(null);
    await load();
    setSaving(null);
  }

  async function deleteCatalog(code: string) {
    if (!confirm(`Supprimer le type « ${code} » ?`)) return;
    const res = await fetch(`/api/admin/obligations-formalites/catalog?code=${encodeURIComponent(code)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) alert(data.error ?? "Erreur");
    await load();
  }

  async function saveCategoryForm(e: React.FormEvent) {
    e.preventDefault();
    if (!editCategory?.code) return;
    setSaving("cat");
    await fetch("/api/admin/obligations-formalites/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editCategory),
    });
    setModal(null);
    setEditCategory(null);
    await load();
    setSaving(null);
  }

  async function saveSubcategoryForm(e: React.FormEvent) {
    e.preventDefault();
    if (!editSubcategory?.code || !editSubcategory.category_code) return;
    setSaving("sub");
    await fetch("/api/admin/obligations-formalites/subcategories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editSubcategory),
    });
    setModal(null);
    setEditSubcategory(null);
    await load();
    setSaving(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["catalog", "categories", "subcategories"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              "rounded-lg border px-4 py-2 text-sm font-medium",
              tab === t ? "border-[var(--ccme-primary)] bg-[var(--ccme-primary)]/5" : ""
            )}
          >
            {t === "catalog" ? "Types catalogue" : t === "categories" ? "Catégories" : "Sous-catégories"}
          </button>
        ))}
        <button
          type="button"
          onClick={() => void load()}
          className="ml-auto inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm"
        >
          <RefreshCw className="h-4 w-4" />
          Actualiser
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Catégories" value={categories.length} />
        <Stat label="Sous-catégories" value={subcategories.length} />
        <Stat label="Types catalogue" value={catalog.length} />
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-[var(--ccme-muted)]">Chargement du catalogue…</p>
      ) : tab === "catalog" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              placeholder="Filtrer le catalogue…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="min-w-[240px] flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                setEditCatalog({
                  code: "",
                  label: "",
                  category: "fiscale",
                  subcategory_code: "tva",
                  frequency: "monthly",
                  default_priority: "medium",
                  is_active: true,
                });
                setModal("catalog");
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              Nouveau type
            </button>
          </div>

          {catalog.length === 0 ? (
            <div className="rounded-xl border border-dashed p-8 text-center text-sm text-[var(--ccme-muted)]">
              Aucun type dans le catalogue. Exécutez la migration seed ou créez un type manuellement.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border bg-white">
              <table className="w-full min-w-[800px] text-sm">
                <thead className="bg-[var(--ccme-surface)] text-left text-xs uppercase text-[var(--ccme-muted)]">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Libellé</th>
                    <th className="px-4 py-3">Catégorie</th>
                    <th className="px-4 py-3">Fréquence</th>
                    <th className="px-4 py-3">Jour échéance</th>
                    <th className="px-4 py-3">Priorité défaut</th>
                    <th className="px-4 py-3">Actif</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.code} className="border-t">
                      <td className="px-4 py-2 font-mono text-xs">{r.code}</td>
                      <td className="px-4 py-2">{r.label}</td>
                      <td className="px-4 py-2 text-[var(--ccme-muted)]">
                        {CATEGORY_LABELS[r.category as ComplianceCategory] ?? r.category}
                      </td>
                      <td className="px-4 py-2">
                        {FREQ_LABELS[r.frequency ?? ""] ?? r.frequency ?? "—"}
                      </td>
                      <td className="px-4 py-2">{r.due_day ?? "—"}</td>
                      <td className="px-4 py-2">
                        <select
                          value={r.default_priority ?? "medium"}
                          disabled={saving === r.code}
                          onChange={(e) => void patchCatalog(r.code, { default_priority: e.target.value })}
                          className="rounded border px-2 py-1 text-xs"
                        >
                          {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <button
                          type="button"
                          disabled={saving === r.code}
                          onClick={() => void patchCatalog(r.code, { is_active: !r.is_active })}
                          className={cn(
                            "rounded-full px-2 py-0.5 text-xs font-semibold",
                            r.is_active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-600"
                          )}
                        >
                          {r.is_active ? "Actif" : "Inactif"}
                        </button>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="rounded p-1 hover:bg-[var(--ccme-surface)]"
                            onClick={() => {
                              setEditCatalog(r);
                              setModal("catalog");
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className="rounded p-1 text-red-600 hover:bg-red-50"
                            onClick={() => void deleteCatalog(r.code)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t px-4 py-2 text-xs text-[var(--ccme-muted)]">
                {filtered.length} / {catalog.length} type(s)
              </p>
            </div>
          )}
        </>
      ) : tab === "categories" ? (
        <EntityTable
          title="Catégories"
          onAdd={() => {
            setEditCategory({ code: "", label: "", label_fr: "", sort_order: 0, is_active: true });
            setModal("category");
          }}
          rows={categories.map((c) => ({
            key: c.code,
            cols: [c.code, c.label_fr, String(c.sort_order), c.is_active ? "Actif" : "Inactif"],
            onEdit: () => {
              setEditCategory(c);
              setModal("category");
            },
            onToggle: () =>
              void fetch("/api/admin/obligations-formalites/categories", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: c.code, is_active: !c.is_active }),
              }).then(() => load()),
          }))}
          headers={["Code", "Libellé FR", "Ordre", "Statut"]}
        />
      ) : (
        <EntityTable
          title="Sous-catégories"
          onAdd={() => {
            setEditSubcategory({
              code: "",
              category_code: categories[0]?.code ?? "fiscale",
              label: "",
              sort_order: 0,
              is_active: true,
            });
            setModal("subcategory");
          }}
          rows={subcategories.map((s) => ({
            key: s.code,
            cols: [
              s.code,
              s.label,
              CATEGORY_LABELS[s.category_code as ComplianceCategory] ?? s.category_code,
              s.is_active ? "Actif" : "Inactif",
            ],
            onEdit: () => {
              setEditSubcategory(s);
              setModal("subcategory");
            },
            onToggle: () =>
              void fetch("/api/admin/obligations-formalites/subcategories", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: s.code, is_active: !s.is_active }),
              }).then(() => load()),
          }))}
          headers={["Code", "Libellé", "Catégorie", "Statut"]}
        />
      )}

      {modal === "catalog" && editCatalog && (
        <Modal title={editCatalog.code ? "Modifier le type" : "Nouveau type catalogue"} onClose={() => setModal(null)}>
          <form onSubmit={saveCatalogForm} className="space-y-3">
            <Field
              label="Code"
              value={editCatalog.code ?? ""}
              onChange={(v) => setEditCatalog({ ...editCatalog, code: v })}
              disabled={catalog.some((c) => c.code === editCatalog.code && editCatalog.code !== "")}
            />
            <Field label="Libellé" value={editCatalog.label ?? ""} onChange={(v) => setEditCatalog({ ...editCatalog, label: v })} />
            <label className="block text-xs font-medium text-[var(--ccme-muted)]">
              Catégorie
              <select
                value={editCatalog.category ?? "fiscale"}
                onChange={(e) => setEditCatalog({ ...editCatalog, category: e.target.value })}
                className="mt-1 w-full rounded border px-2 py-1.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label_fr}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[var(--ccme-muted)]">
              Sous-catégorie
              <select
                value={editCatalog.subcategory_code ?? ""}
                onChange={(e) => setEditCatalog({ ...editCatalog, subcategory_code: e.target.value })}
                className="mt-1 w-full rounded border px-2 py-1.5 text-sm"
              >
                {subcategories
                  .filter((s) => s.category_code === editCatalog.category)
                  .map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.label}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[var(--ccme-muted)]">
              Fréquence
              <select
                value={editCatalog.frequency ?? "monthly"}
                onChange={(e) => setEditCatalog({ ...editCatalog, frequency: e.target.value })}
                className="mt-1 w-full rounded border px-2 py-1.5 text-sm"
              >
                {Object.entries(FREQ_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Jour échéance"
              type="number"
              value={String(editCatalog.due_day ?? "")}
              onChange={(v) => setEditCatalog({ ...editCatalog, due_day: v ? Number(v) : null })}
            />
            <button type="submit" disabled={saving === "form"} className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm text-white">
              Enregistrer
            </button>
          </form>
        </Modal>
      )}

      {modal === "category" && editCategory && (
        <Modal title="Catégorie" onClose={() => setModal(null)}>
          <form onSubmit={saveCategoryForm} className="space-y-3">
            <Field label="Code" value={editCategory.code ?? ""} onChange={(v) => setEditCategory({ ...editCategory, code: v })} />
            <Field label="Label EN" value={editCategory.label ?? ""} onChange={(v) => setEditCategory({ ...editCategory, label: v })} />
            <Field label="Libellé FR" value={editCategory.label_fr ?? ""} onChange={(v) => setEditCategory({ ...editCategory, label_fr: v })} />
            <Field label="Ordre" type="number" value={String(editCategory.sort_order ?? 0)} onChange={(v) => setEditCategory({ ...editCategory, sort_order: Number(v) })} />
            <button type="submit" className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm text-white">
              Enregistrer
            </button>
          </form>
        </Modal>
      )}

      {modal === "subcategory" && editSubcategory && (
        <Modal title="Sous-catégorie" onClose={() => setModal(null)}>
          <form onSubmit={saveSubcategoryForm} className="space-y-3">
            <Field label="Code" value={editSubcategory.code ?? ""} onChange={(v) => setEditSubcategory({ ...editSubcategory, code: v })} />
            <Field label="Libellé" value={editSubcategory.label ?? ""} onChange={(v) => setEditSubcategory({ ...editSubcategory, label: v })} />
            <label className="block text-xs font-medium text-[var(--ccme-muted)]">
              Catégorie parente
              <select
                value={editSubcategory.category_code ?? ""}
                onChange={(e) => setEditSubcategory({ ...editSubcategory, category_code: e.target.value })}
                className="mt-1 w-full rounded border px-2 py-1.5 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label_fr}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm text-white">
              Enregistrer
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border bg-white p-4">
      <p className="text-xs text-[var(--ccme-muted)]">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}

function EntityTable({
  title,
  headers,
  rows,
  onAdd,
}: {
  title: string;
  headers: string[];
  rows: { key: string; cols: string[]; onEdit: () => void; onToggle: () => void }[];
  onAdd: () => void;
}) {
  return (
    <div className="space-y-3">
      <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm">
        <Plus className="h-4 w-4" />
        Ajouter — {title}
      </button>
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-[var(--ccme-surface)] text-xs uppercase text-[var(--ccme-muted)]">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-4 py-3 text-left">
                {h}
              </th>
            ))}
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-t">
              {r.cols.map((c, i) => (
                <td key={i} className="px-4 py-2">
                  {c}
                </td>
              ))}
              <td className="px-4 py-2">
                <button type="button" onClick={r.onEdit} className="mr-2 text-xs text-[var(--ccme-primary)]">
                  Modifier
                </button>
                <button type="button" onClick={r.onToggle} className="text-xs text-[var(--ccme-muted)]">
                  Activer/Désactiver
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-semibold text-[var(--ccme-primary)]">{title}</h3>
          <button type="button" onClick={onClose} className="text-sm text-[var(--ccme-muted)]">
            Fermer
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  disabled,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block text-xs font-medium text-[var(--ccme-muted)]">
      {label}
      <input
        type={type}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded border px-2 py-1.5 text-sm disabled:bg-gray-100"
      />
    </label>
  );
}
