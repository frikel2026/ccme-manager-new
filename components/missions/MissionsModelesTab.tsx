"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Modele {
  id: string;
  nom: string;
  type_mission: string;
  contenu_defaut: {
    perimetre?: string[];
    obligations_cabinet?: string[];
    obligations_client?: string[];
  };
  honoraires_defaut: number | null;
  is_actif: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  comptabilite: "Comptabilité",
  audit: "Audit",
  fiscal: "Fiscal",
  paie: "Paie",
  juridique: "Juridique",
  ponctuel: "Ponctuel",
};

interface Props {
  modeles: Array<Record<string, unknown>>;
}

export function MissionsModelesTab({ modeles: initial }: Props) {
  const router = useRouter();
  const [list] = useState(initial as unknown as Modele[]);
  const [showAdd, setShowAdd] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({
    nom: "",
    type_mission: "comptabilite",
    honoraires_defaut: "",
  });

  async function handleCreate() {
    if (!form.nom) return;
    const res = await fetch("/api/admin/cabinet/missions/modeles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom: form.nom,
        type_mission: form.type_mission,
        honoraires_defaut: form.honoraires_defaut ? Number(form.honoraires_defaut) : null,
        contenu_defaut: { perimetre: [], obligations_cabinet: [], obligations_client: [] },
      }),
    });
    if ((await res.json()).ok) {
      setShowAdd(false);
      setForm({ nom: "", type_mission: "comptabilite", honoraires_defaut: "" });
      router.refresh();
    }
  }

  async function handleDeactivate(id: string) {
    await fetch(`/api/admin/cabinet/missions/modeles?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[var(--ccme-muted)]">{list.length} modèle(s) actif(s)</p>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
        >
          + Nouveau modèle
        </button>
      </div>

      {showAdd && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <input
              placeholder="Nom du modèle"
              value={form.nom}
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
            <select
              value={form.type_mission}
              onChange={(e) => setForm({ ...form, type_mission: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              {Object.entries(TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Honoraires par défaut (HT)"
              value={form.honoraires_defaut}
              onChange={(e) => setForm({ ...form, honoraires_defaut: e.target.value })}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            />
          </div>
          <button onClick={handleCreate} className="rounded-lg bg-green-600 px-4 py-2 text-xs text-white">
            Créer
          </button>
        </div>
      )}

      <div className="space-y-3">
        {list.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden"
          >
            <div
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-[var(--ccme-surface)]"
              onClick={() => setExpanded(expanded === m.id ? null : m.id)}
            >
              <div className="flex items-center gap-3">
                <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                  {TYPE_LABELS[m.type_mission] || m.type_mission}
                </span>
                <span className="font-medium text-sm">{m.nom}</span>
              </div>
              <div className="flex items-center gap-3">
                {m.honoraires_defaut && (
                  <span className="text-xs text-[var(--ccme-muted)]">
                    {m.honoraires_defaut.toLocaleString()} MAD/mois
                  </span>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); handleDeactivate(m.id); }}
                  className="rounded border border-red-200 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"
                >
                  Désactiver
                </button>
              </div>
            </div>

            {expanded === m.id && m.contenu_defaut && (
              <div className="border-t border-[var(--ccme-border)] p-4 space-y-3">
                {m.contenu_defaut.perimetre && m.contenu_defaut.perimetre.length > 0 && (
                  <div>
                    <h5 className="text-xs font-medium text-[var(--ccme-muted)] mb-1">Périmètre</h5>
                    <ul className="list-disc list-inside text-xs space-y-0.5">
                      {m.contenu_defaut.perimetre.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                )}
                {m.contenu_defaut.obligations_cabinet && m.contenu_defaut.obligations_cabinet.length > 0 && (
                  <div>
                    <h5 className="text-xs font-medium text-[var(--ccme-muted)] mb-1">Obligations du cabinet</h5>
                    <ul className="list-disc list-inside text-xs space-y-0.5">
                      {m.contenu_defaut.obligations_cabinet.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                )}
                {m.contenu_defaut.obligations_client && m.contenu_defaut.obligations_client.length > 0 && (
                  <div>
                    <h5 className="text-xs font-medium text-[var(--ccme-muted)] mb-1">Obligations du client</h5>
                    <ul className="list-disc list-inside text-xs space-y-0.5">
                      {m.contenu_defaut.obligations_client.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
