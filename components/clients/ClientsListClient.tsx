"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getRecurringObligations } from "@/lib/compliance/catalog";
import { CATEGORY_LABELS } from "@/lib/compliance/constants";

interface Client {
  id: number;
  raison_sociale: string;
  name: string;
  ice: string;
  if_fiscal: string;
  ville: string;
  telephone: string;
  email: string;
  statut: string;
  has_active_billing: boolean;
  honoraires_mensuels: number;
  billing_frequency: string;
  client_code: string;
  forme_juridique: string;
}

interface Props {
  clients: Array<Record<string, unknown>>;
  obligationsByClient?: Record<string, string[]>;
}

export function ClientsListClient({ clients, obligationsByClient = {} }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [obligationFilter, setObligationFilter] = useState("");

  const obligationOptions = useMemo(() => {
    return getRecurringObligations().sort((a, b) => {
      const catCompare = a.category.localeCompare(b.category);
      if (catCompare !== 0) return catCompare;
      return a.label.localeCompare(b.label);
    });
  }, []);

  const filtered = (clients as unknown as Client[]).filter((c) => {
    const matchSearch =
      !search ||
      (c.raison_sociale || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.ice || "").includes(search) ||
      (c.if_fiscal || "").includes(search) ||
      (c.client_code || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.ville || "").toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || c.statut === statusFilter;
    const matchObligation =
      !obligationFilter || (obligationsByClient[String(c.id)] || []).includes(obligationFilter);
    return matchSearch && matchStatus && matchObligation;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[280px]">
          <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ccme-muted-light)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input
            type="text"
            placeholder="Rechercher par nom, ICE, IF, code, ville..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white pl-10 pr-4 text-[13px] transition-colors focus:border-[var(--ccme-primary)]/30 focus:ring-2 focus:ring-[var(--ccme-primary)]/5"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-3 text-[13px] transition-colors hover:border-[var(--ccme-border-strong)]"
        >
          <option value="">Tous les statuts</option>
          <option value="Actif">Actif</option>
          <option value="Inactif">Inactif</option>
          <option value="Suspendu">Suspendu</option>
          <option value="Archivé">Archivé</option>
        </select>
        <select
          value={obligationFilter}
          onChange={(e) => setObligationFilter(e.target.value)}
          className="h-10 max-w-[260px] rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-3 text-[13px] transition-colors hover:border-[var(--ccme-border-strong)]"
          title="Filtrer par obligation récurrente"
        >
          <option value="">Toutes obligations</option>
          {obligationOptions.map((o) => (
            <option key={o.code} value={o.code}>
              {CATEGORY_LABELS[o.category]} — {o.label}
            </option>
          ))}
        </select>
        {obligationFilter && (
          <button
            type="button"
            onClick={() => setObligationFilter("")}
            className="text-[11px] font-medium text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]"
          >
            Réinitialiser
          </button>
        )}
        <span className="self-center rounded-full bg-[var(--ccme-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--ccme-muted)] ring-1 ring-[var(--ccme-border)]">
          {filtered.length} client{filtered.length > 1 ? "s" : ""}
        </span>
      </div>

      <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white shadow-[var(--shadow-card)]">
        <div className="overflow-x-auto executive-scroll">
          <table className="w-full min-w-[800px] text-[13px]">
            <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
              <tr>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Code</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Raison sociale</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">ICE</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Ville</th>
                <th className="px-5 py-3.5 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Honoraires</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Fréquence</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Statut</th>
                <th className="px-5 py-3.5 text-left text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ccme-border)]">
              {filtered.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-[var(--ccme-surface)]/60">
                  <td className="px-5 py-4 font-mono text-[11px] text-[var(--ccme-muted)]">{c.client_code || "—"}</td>
                  <td className="px-5 py-4">
                    <Link href={`/admin/clients/${c.id}`} className="font-semibold text-[var(--ccme-primary)] hover:text-[var(--ccme-accent)] transition-colors">
                      {c.raison_sociale || c.name || "—"}
                    </Link>
                  </td>
                  <td className="px-5 py-4 font-mono text-[11px] text-[var(--ccme-muted)]">{c.ice || "—"}</td>
                  <td className="px-5 py-4 text-[var(--ccme-primary)]">{c.ville || "—"}</td>
                  <td className="px-5 py-4 text-right tabular-nums font-medium text-[var(--ccme-primary)]">
                    {c.honoraires_mensuels ? `${Number(c.honoraires_mensuels).toLocaleString()} MAD` : "—"}
                  </td>
                  <td className="px-5 py-4 capitalize text-[var(--ccme-muted)]">{c.billing_frequency || "—"}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
                      c.statut === "Actif" ? "bg-emerald-50 text-emerald-700 ring-emerald-600/10" :
                      c.statut === "Inactif" ? "bg-slate-50 text-slate-600 ring-slate-500/10" :
                      "bg-amber-50 text-amber-800 ring-amber-600/10"
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${
                        c.statut === "Actif" ? "bg-emerald-500" :
                        c.statut === "Inactif" ? "bg-slate-400" :
                        "bg-amber-500"
                      }`} />
                      {c.statut || "Actif"}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex gap-1.5">
                      <Link
                        href={`/admin/clients/${c.id}`}
                        className="rounded-[var(--radius-sm)] border border-[var(--ccme-border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ccme-primary)] transition-colors hover:bg-[var(--ccme-surface)] hover:border-[var(--ccme-border-strong)]"
                      >
                        Fiche
                      </Link>
                      <Link
                        href={`/admin/clients/${c.id}/edit`}
                        className="rounded-[var(--radius-sm)] border border-[var(--ccme-border)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ccme-muted)] transition-colors hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
                      >
                        Éditer
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-[13px] text-[var(--ccme-muted)]">
                    Aucun client trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
