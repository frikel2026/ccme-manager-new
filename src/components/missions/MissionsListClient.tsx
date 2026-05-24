"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, LayoutGrid } from "lucide-react";
import { useMissions } from "@/src/hooks/useMissions";
import { useToast } from "@/src/components/ui/Toast";
import { Skeleton } from "@/src/components/ui/skeleton";
import {
  MISSION_STATUT_LABELS,
  TYPE_MISSION_OPTIONS,
  TYPE_FACTURATION_OPTIONS,
  PRIORITE_OPTIONS,
} from "@/src/lib/missions/constants";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type Mission = Database["public"]["Tables"]["missions"]["Row"];
type Client = { id: string; raison_sociale: string };

export function MissionsListClient() {
  const { fetchMissions, createMission, loading } = useMissions();
  const showToast = useToast();
  const [missions, setMissions] = useState<Mission[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [filterStatut, setFilterStatut] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    titre: "",
    client_id: "",
    type_mission: "comptabilite",
    type_facturation: "regie",
    priorite: "normale",
    date_debut: "",
    date_fin_prevue: "",
    heures_prevues: "0",
    taux_horaire_defaut: "0",
    budget_prevu: "0",
  });

  useEffect(() => {
    (async () => {
      const [m, cRes] = await Promise.all([
        fetchMissions(filterStatut ? { statut: filterStatut } : undefined),
        createErpClient().from("erp_clients").select("id, raison_sociale").order("raison_sociale"),
      ]);
      setMissions(m);
      setClients((cRes.data ?? []) as Client[]);
    })();
  }, [fetchMissions, filterStatut]);

  const kpis = useMemo(() => {
    const enCours = missions.filter((m) => m.statut === "en_cours").length;
    const terminees = missions.filter((m) => m.statut === "terminee").length;
    const heures = missions.reduce((s, m) => s + Number(m.heures_reelles ?? 0), 0);
    return { total: missions.length, enCours, terminees, heures };
  }, [missions]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.titre.trim()) return;
    setSaving(true);
    try {
      await createMission({
        titre: form.titre.trim(),
        client_id: form.client_id || null,
        type_mission: form.type_mission,
        type_facturation: form.type_facturation,
        priorite: form.priorite,
        date_debut: form.date_debut || null,
        date_fin_prevue: form.date_fin_prevue || null,
        heures_prevues: Number(form.heures_prevues) || 0,
        taux_horaire_defaut: Number(form.taux_horaire_defaut) || 0,
        budget_prevu: Number(form.budget_prevu) || 0,
        statut: "en_attente",
      });
      showToast("Mission créée");
      setShowForm(false);
      setForm({ ...form, titre: "" });
      setMissions(await fetchMissions(filterStatut ? { statut: filterStatut } : undefined));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur création", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-accent">Missions</h1>
          <p className="text-sm text-muted-foreground">Pilotage des missions cabinet et lettres de mission</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-primary hover:bg-[#d4b55e]"
        >
          <Plus className="h-4 w-4" />
          Nouvelle mission
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Total", value: kpis.total },
          { label: "En cours", value: kpis.enCours },
          { label: "Terminées", value: kpis.terminees },
          { label: "Heures réelles", value: `${kpis.heures}h` },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-border bg-[#111b2e] p-4">
            <p className="text-xs uppercase text-muted-foreground">{k.label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{loading ? "—" : k.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
        >
          <option value="">Tous statuts</option>
          {Object.entries(MISSION_STATUT_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border bg-muted dark:bg-[#0d1520] text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Réf.</th>
                <th className="px-4 py-3">Titre</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Avancement</th>
                <th className="px-4 py-3">Échéance</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {missions.map((m) => (
                <tr key={m.id} className="border-b border-border/60 hover:bg-muted/50">
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{m.reference ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Link href={`/missions/${m.id}`} className="font-medium hover:text-accent">
                      {m.titre}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{MISSION_STATUT_LABELS[m.statut ?? ""] ?? m.statut}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-[#1e2d42]">
                        <div
                          className="h-full bg-accent"
                          style={{ width: `${m.avancement ?? 0}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums">{m.avancement ?? 0}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{m.date_fin_prevue ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/missions/${m.id}/kanban`}
                      className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      Kanban
                    </Link>
                  </td>
                </tr>
              ))}
              {missions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    Aucune mission — créez la première.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreate}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-[#111b2e] p-6"
          >
            <h2 className="text-lg font-semibold text-accent">Nouvelle mission</h2>
            <div className="mt-4 space-y-3">
              <input
                required
                placeholder="Titre *"
                value={form.titre}
                onChange={(e) => setForm({ ...form, titre: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
              />
              <select
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
              >
                <option value="">Client (optionnel)</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.raison_sociale}
                  </option>
                ))}
              </select>
              <select
                value={form.type_mission}
                onChange={(e) => setForm({ ...form, type_mission: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
              >
                {TYPE_MISSION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.type_facturation}
                  onChange={(e) => setForm({ ...form, type_facturation: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                >
                  {TYPE_FACTURATION_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <select
                  value={form.priorite}
                  onChange={(e) => setForm({ ...form, priorite: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                >
                  {PRIORITE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={form.date_debut}
                  onChange={(e) => setForm({ ...form, date_debut: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={form.date_fin_prevue}
                  onChange={(e) => setForm({ ...form, date_fin_prevue: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  step="0.5"
                  placeholder="Heures prévues"
                  value={form.heures_prevues}
                  onChange={(e) => setForm({ ...form, heures_prevues: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Taux/h"
                  value={form.taux_horaire_defaut}
                  onChange={(e) => setForm({ ...form, taux_horaire_defaut: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Budget"
                  value={form.budget_prevu}
                  onChange={(e) => setForm({ ...form, budget_prevu: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-primary disabled:opacity-50"
              >
                {saving ? "Création…" : "Créer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
