"use client";

import { useEffect, useState } from "react";
import { X, Clock } from "lucide-react";
import { useMissions } from "@/src/hooks/useMissions";
import { useToast } from "@/src/components/ui/Toast";
import { createErpClient } from "@/src/lib/supabase";
import type { Database } from "@/src/types/database";

type Tache = Database["public"]["Tables"]["taches"]["Row"];
type Employe = { id: string; nom: string; prenom: string };

type Props = {
  task: Tache;
  missionId: string;
  onClose: () => void;
  onUpdated: (task: Tache) => void;
};

export function TaskSheet({ task, missionId, onClose, onUpdated }: Props) {
  const { upsertTache, logHeures } = useMissions();
  const showToast = useToast();
  const [employes, setEmployes] = useState<Employe[]>([]);
  const [heures, setHeures] = useState<Tache["heures_reelles"]>(task.heures_reelles);
  const [form, setForm] = useState({
    titre: task.titre,
    description: "",
    assigne_a: task.assigne_a ?? "",
    date_echeance: task.date_echeance ?? "",
    heures_estimees: String(task.heures_estimees ?? 0),
  });
  const [heureForm, setHeureForm] = useState({
    employe_id: "",
    heures: "1",
    facturable: true,
    taux_horaire: "0",
    note: "",
    date: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const [entries, setEntries] = useState<Array<Record<string, unknown>>>([]);

  useEffect(() => {
    (async () => {
      const supabase = createErpClient();
      const [empRes, hRes] = await Promise.all([
        supabase.from("employes").select("id, nom, prenom").eq("statut", "actif"),
        supabase.from("tache_heures").select("*").eq("tache_id", task.id).order("date", { ascending: false }),
      ]);
      setEmployes((empRes.data ?? []) as Employe[]);
      setEntries(hRes.data ?? []);
    })();
  }, [task.id]);

  const montantLive =
    heureForm.facturable && heureForm.heures && heureForm.taux_horaire
      ? (Number(heureForm.heures) * Number(heureForm.taux_horaire)).toFixed(2)
      : "0";

  async function saveTask() {
    setSaving(true);
    try {
      const updated = await upsertTache({
        id: task.id,
        mission_id: missionId,
        titre: form.titre,
        assigne_a: form.assigne_a || null,
        date_echeance: form.date_echeance || null,
        heures_estimees: Number(form.heures_estimees) || 0,
        statut: task.statut ?? "todo",
      });
      onUpdated(updated);
      showToast("Tâche enregistrée");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur", "error");
    } finally {
      setSaving(false);
    }
  }

  async function addHeures() {
    if (!heureForm.employe_id || !heureForm.heures) {
      showToast("Employé et heures requis", "error");
      return;
    }
    try {
      const row = await logHeures({
        tache_id: task.id,
        employe_id: heureForm.employe_id,
        mission_id: missionId,
        date: heureForm.date,
        heures: Number(heureForm.heures),
        facturable: heureForm.facturable,
        taux_horaire: Number(heureForm.taux_horaire) || 0,
        mode: "manuel",
        note: heureForm.note || null,
      });
      setEntries((prev) => [row as Record<string, unknown>, ...prev]);
      const total = entries.reduce((s, r) => s + Number(r.heures ?? 0), 0) + Number(heureForm.heures);
      setHeures(total);
      showToast("Heures enregistrées");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Erreur heures", "error");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50">
      <div className="flex h-full w-full max-w-md flex-col border-l border-border bg-[#111b2e] shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="font-semibold text-accent">Détail tâche</h2>
          <button type="button" onClick={onClose} className="rounded p-1 hover:bg-[#1e2d42]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <input
            value={form.titre}
            onChange={(e) => setForm({ ...form, titre: e.target.value })}
            className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm font-medium"
          />
          <select
            value={form.assigne_a}
            onChange={(e) => setForm({ ...form, assigne_a: e.target.value })}
            className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
          >
            <option value="">Non assigné</option>
            {employes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.prenom} {e.nom}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={form.date_echeance}
            onChange={(e) => setForm({ ...form, date_echeance: e.target.value })}
            className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="0.5"
            placeholder="Heures estimées"
            value={form.heures_estimees}
            onChange={(e) => setForm({ ...form, heures_estimees: e.target.value })}
            className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={saveTask}
            disabled={saving}
            className="w-full rounded-lg bg-accent py-2 text-sm font-medium text-primary"
          >
            Enregistrer
          </button>

          <div className="border-t border-border pt-4">
            <h3 className="flex items-center gap-2 text-sm font-medium text-accent">
              <Clock className="h-4 w-4" />
              Saisie d&apos;heures ({heures ?? 0}h total)
            </h3>
            <div className="mt-3 space-y-2">
              <select
                value={heureForm.employe_id}
                onChange={(e) => setHeureForm({ ...heureForm, employe_id: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
              >
                <option value="">Collaborateur</option>
                {employes.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.prenom} {e.nom}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.1"
                  value={heureForm.heures}
                  onChange={(e) => setHeureForm({ ...heureForm, heures: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Taux/h"
                  value={heureForm.taux_horaire}
                  onChange={(e) => setHeureForm({ ...heureForm, taux_horaire: e.target.value })}
                  className="rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={heureForm.facturable}
                  onChange={(e) => setHeureForm({ ...heureForm, facturable: e.target.checked })}
                />
                Facturable
              </label>
              <p className="text-xs text-muted-foreground">Montant : {montantLive} MAD</p>
              <input
                type="date"
                value={heureForm.date}
                onChange={(e) => setHeureForm({ ...heureForm, date: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
              />
              <textarea
                placeholder="Note"
                value={heureForm.note}
                onChange={(e) => setHeureForm({ ...heureForm, note: e.target.value })}
                className="w-full rounded-lg border border-border bg-muted dark:bg-[#0d1520] px-3 py-2 text-sm"
                rows={2}
              />
              <button
                type="button"
                onClick={addHeures}
                className="w-full rounded-lg border border-accent py-2 text-sm text-accent"
              >
                Ajouter les heures
              </button>
            </div>
            <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
              {entries.slice(0, 5).map((e) => (
                <li key={String(e.id)}>
                  {String(e.date)} — {String(e.heures)}h {e.facturable ? "(fact.)" : ""}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
