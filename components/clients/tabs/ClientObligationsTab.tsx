"use client";

import { useMemo, useState } from "react";
import { Search, CheckCircle2 } from "lucide-react";
import { getRecurringObligations } from "@/lib/compliance/catalog";
import { CATEGORY_LABELS } from "@/lib/compliance/constants";
import type { ComplianceCategory, CatalogEntry } from "@/lib/compliance/types";
import { COMPLIANCE_CATEGORIES } from "@/lib/compliance/types";
import { cn } from "@/lib/utils";

type Props = {
  clientId: string;
  initialObligations?: string[];
  onSave?: (codes: string[]) => void;
  /**
   * Si true (par défaut) : un bouton "Enregistrer" appelle l'API.
   * Si false : seul le callback `onChange` est utilisé (mode création où le client
   * n'existe pas encore — les codes sont ensuite persistés par le parent).
   */
  autoSave?: boolean;
  /** Notifie le parent à chaque changement de cochage (utilisé en mode création). */
  onChange?: (codes: string[]) => void;
};

export function ClientObligationsTab({
  clientId,
  initialObligations = [],
  onSave,
  autoSave = true,
  onChange,
}: Props) {
  const [enabledCodes, setEnabledCodes] = useState<Set<string>>(new Set(initialObligations));
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const recurringObligations = useMemo(() => getRecurringObligations(), []);

  const grouped = useMemo(() => {
    const q = search.toLowerCase();
    const map = new Map<ComplianceCategory, CatalogEntry[]>();
    for (const o of recurringObligations) {
      if (categoryFilter && o.category !== categoryFilter) continue;
      if (q && !o.label.toLowerCase().includes(q) && !o.code.toLowerCase().includes(q)) continue;
      const list = map.get(o.category) || [];
      list.push(o);
      map.set(o.category, list);
    }
    return map;
  }, [recurringObligations, search, categoryFilter]);

  function toggle(code: string) {
    setEnabledCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      onChange?.(Array.from(next));
      return next;
    });
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    const codes = Array.from(enabledCodes);
    try {
      await fetch("/api/admin/clients/obligations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_id: clientId, obligation_codes: codes }),
      });
      onSave?.(codes);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  const enabledCount = enabledCodes.size;
  const totalRecurring = recurringObligations.length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--ccme-primary)]">
            Obligations récurrentes du client
          </h3>
          <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">
            Cochez les obligations périodiques applicables. Les opérations ponctuelles sont gérées dans leurs modules.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-[var(--ccme-accent-muted)] px-3 py-1 text-[11px] font-semibold text-[var(--ccme-accent)]">
            {enabledCount} / {totalRecurring} actives
          </span>
          {autoSave && (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-primary text-[12px]"
            >
              {saving ? "Enregistrement..." : saved ? "✓ Enregistré" : "Enregistrer"}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted-light)]" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Rechercher une obligation..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white pl-10 pr-4 text-[13px] transition-colors focus:border-[var(--ccme-primary)]/30 focus:ring-2 focus:ring-[var(--ccme-primary)]/5"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-3 text-[13px]"
        >
          <option value="">Toutes catégories</option>
          {COMPLIANCE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
          ))}
        </select>
      </div>

      {/* Obligations by category */}
      <div className="space-y-4">
        {COMPLIANCE_CATEGORIES.map((cat) => {
          const items = grouped.get(cat);
          if (!items || items.length === 0) return null;
          const catEnabled = items.filter((o) => enabledCodes.has(o.code)).length;

          return (
            <div
              key={cat}
              className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-5 py-3">
                <h4 className="text-[13px] font-semibold text-[var(--ccme-primary)]">
                  {CATEGORY_LABELS[cat]}
                </h4>
                <span className="text-[11px] font-medium text-[var(--ccme-muted)]">
                  {catEnabled > 0 && (
                    <span className="mr-1 inline-flex items-center gap-1 text-emerald-600">
                      <CheckCircle2 className="h-3 w-3" /> {catEnabled}
                    </span>
                  )}
                  {items.length} obligations
                </span>
              </div>
              <div className="divide-y divide-[var(--ccme-border)]">
                {items.map((o) => {
                  const checked = enabledCodes.has(o.code);
                  return (
                    <label
                      key={o.code}
                      className={cn(
                        "flex cursor-pointer items-center gap-4 px-5 py-3 transition-colors hover:bg-[var(--ccme-surface)]/60",
                        checked && "bg-emerald-50/40"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(o.code)}
                        className="h-4 w-4 rounded border-[var(--ccme-border-strong)] text-[var(--ccme-primary)] accent-[var(--ccme-primary)]"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[13px] font-medium text-[var(--ccme-primary)]">
                          {o.label}
                        </span>
                        <span className="ml-2 text-[11px] text-[var(--ccme-muted-light)]">
                          {o.frequency === "monthly" ? "Mensuel" : o.frequency === "quarterly" ? "Trimestriel" : "Annuel"}
                        </span>
                      </div>
                      {o.filingPlatform && (
                        <span className="hidden text-[10px] text-[var(--ccme-muted-light)] sm:block">
                          {o.filingPlatform}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {grouped.size === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--ccme-border)] p-8 text-center">
          <p className="text-[13px] text-[var(--ccme-muted)]">Aucune obligation trouvée</p>
        </div>
      )}
    </div>
  );
}
