"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, AlertTriangle } from "lucide-react";
import { useJuridique } from "@/src/hooks/useJuridique";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  TYPE_ACTE_OPTIONS,
  ACTE_STATUT_LABELS,
  ACTE_STATUT_COLORS,
  alerteLevel,
  type ActeStatut,
} from "@/src/lib/juridique/constants";
import { createErpClient } from "@/src/lib/supabase";

type ActeRow = {
  id: string;
  titre: string;
  reference: string | null;
  type_acte: string;
  statut: string | null;
  date_acte: string | null;
  alerte_renouvellement: string | null;
  erp_clients: { raison_sociale: string } | null;
};

export function ActesListClient() {
  const { fetchActes, loading } = useJuridique();
  const [actes, setActes] = useState<ActeRow[]>([]);
  const [filters, setFilters] = useState({ type_acte: "", statut: "", date_debut: "", date_fin: "" });

  useEffect(() => {
    (async () => {
      const rows = await fetchActes({
        type_acte: filters.type_acte || undefined,
        statut: filters.statut || undefined,
        date_debut: filters.date_debut || undefined,
        date_fin: filters.date_fin || undefined,
      });
      setActes(rows as ActeRow[]);
    })();
  }, [fetchActes, filters]);

  const alertes = useMemo(
    () =>
      actes.filter((a) => {
        const lvl = alerteLevel(a.alerte_renouvellement);
        return lvl === "j30" || lvl === "j7" || lvl === "past";
      }),
    [actes]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#c9a84c]">Actes & formalités</h1>
          <p className="text-sm text-[#8fa3bf]">Suivi juridique et alertes de renouvellement</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/juridique/modeles"
            className="inline-flex items-center gap-2 rounded-lg border border-[#1e2d42] px-4 py-2 text-sm font-medium text-[#c9a84c] hover:bg-[#111b2e]"
          >
            Modèles juridiques ERP
          </Link>
          <Link
            href="/juridique/nouveau"
            className="inline-flex items-center gap-2 rounded-lg bg-[#c9a84c] px-4 py-2 text-sm font-medium text-[#0d1520]"
          >
            <Plus className="h-4 w-4" />
            Nouvel acte
          </Link>
        </div>
      </div>

      {alertes.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
          <p className="flex items-center gap-2 text-sm font-medium text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            {alertes.length} alerte(s) renouvellement (J-30 / J-7 / dépassée)
          </p>
          <ul className="mt-2 space-y-1 text-xs text-amber-200/80">
            {alertes.slice(0, 5).map((a) => (
              <li key={a.id}>
                <Link href={`/juridique/${a.id}`} className="hover:underline">
                  {a.reference} — {a.titre} ({a.alerte_renouvellement})
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <select
          value={filters.type_acte}
          onChange={(e) => setFilters({ ...filters, type_acte: e.target.value })}
          className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        >
          <option value="">Tous types</option>
          {TYPE_ACTE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          value={filters.statut}
          onChange={(e) => setFilters({ ...filters, statut: e.target.value })}
          className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        >
          <option value="">Tous statuts</option>
          {Object.entries(ACTE_STATUT_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={filters.date_debut}
          onChange={(e) => setFilters({ ...filters, date_debut: e.target.value })}
          className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={filters.date_fin}
          onChange={(e) => setFilters({ ...filters, date_fin: e.target.value })}
          className="rounded-lg border border-[#1e2d42] bg-[#0d1520] px-3 py-2 text-sm"
        />
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#1e2d42]">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-[#1e2d42] bg-[#0d1520] text-left text-xs uppercase text-[#6b7f9e]">
              <tr>
                <th className="px-4 py-3">Réf.</th>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Alerte</th>
              </tr>
            </thead>
            <tbody>
              {actes.map((a) => {
                const lvl = alerteLevel(a.alerte_renouvellement);
                return (
                  <tr key={a.id} className="border-b border-[#1e2d42]/60 hover:bg-[#152033]">
                    <td className="px-4 py-3 font-mono text-xs">{a.reference ?? "—"}</td>
                    <td className="px-4 py-3">
                      <Link href={`/juridique/${a.id}`} className="font-medium hover:text-[#c9a84c]">
                        {a.titre}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[#8fa3bf]">{a.erp_clients?.raison_sociale ?? "—"}</td>
                    <td className="px-4 py-3">{TYPE_ACTE_OPTIONS.find((o) => o.value === a.type_acte)?.label ?? a.type_acte}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs ${
                          ACTE_STATUT_COLORS[(a.statut as ActeStatut) ?? "brouillon"]
                        }`}
                      >
                        {ACTE_STATUT_LABELS[(a.statut as ActeStatut) ?? "brouillon"]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {lvl === "none" ? (
                        "—"
                      ) : (
                        <span
                          className={`text-xs ${
                            lvl === "past" || lvl === "j7" ? "text-red-400" : "text-amber-400"
                          }`}
                        >
                          {a.alerte_renouvellement}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {actes.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#6b7f9e]">
                    Aucun acte juridique.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
