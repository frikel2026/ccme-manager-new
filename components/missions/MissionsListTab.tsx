"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MissionForm } from "./MissionForm";

interface Mission {
  id: string;
  reference: string;
  client_id: number;
  type_mission: string;
  date_debut: string;
  date_fin: string | null;
  statut: string;
  statut_signature: string;
  montant_honoraires_ht: number | null;
  clients?: { id: number; raison_sociale: string; name: string };
  mission_modeles?: { id: string; nom: string };
}

const STATUT_LABELS: Record<string, string> = {
  brouillon: "Brouillon",
  envoyee: "Envoyée",
  signee: "Signée",
  expiree: "Expirée",
  resiliee: "Résiliée",
};

const STATUT_COLORS: Record<string, string> = {
  brouillon: "bg-gray-100 text-gray-700",
  envoyee: "bg-blue-100 text-blue-700",
  signee: "bg-green-100 text-green-700",
  expiree: "bg-amber-100 text-amber-700",
  resiliee: "bg-red-100 text-red-700",
};

const SIGNATURE_LABELS: Record<string, string> = {
  non_signe: "Non signé",
  signe_cabinet: "Signé cabinet",
  signe_client: "Signé client",
  signe_complet: "Signé 2 parties",
};

const TYPE_LABELS: Record<string, string> = {
  comptabilite: "Comptabilité",
  audit: "Audit",
  fiscal: "Fiscal",
  paie: "Paie",
  juridique: "Juridique",
  ponctuel: "Ponctuel",
};

interface Props {
  missions: Array<Record<string, unknown>>;
  clients: Array<Record<string, unknown>>;
  modeles: Array<Record<string, unknown>>;
}

export function MissionsListTab({ missions: initialMissions, clients, modeles }: Props) {
  const router = useRouter();
  const [list] = useState(initialMissions as unknown as Mission[]);
  const [showForm, setShowForm] = useState(false);
  const [filterStatut, setFilterStatut] = useState("");
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");

  const filtered = list.filter((m) => {
    if (filterStatut && m.statut !== filterStatut) return false;
    if (filterType && m.type_mission !== filterType) return false;
    if (search) {
      const q = search.toLowerCase();
      const clientName = m.clients?.raison_sociale || m.clients?.name || "";
      if (
        !m.reference.toLowerCase().includes(q) &&
        !clientName.toLowerCase().includes(q)
      )
        return false;
    }
    return true;
  });

  async function handleDuplicate(mission: Mission) {
    const res = await fetch("/api/admin/cabinet/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: mission.client_id,
        type_mission: mission.type_mission,
        date_debut: new Date().toISOString().split("T")[0],
        montant_honoraires_ht: mission.montant_honoraires_ht,
      }),
    });
    if ((await res.json()).ok) router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          placeholder="Rechercher (réf, client)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm w-60"
        />
        <select
          value={filterStatut}
          onChange={(e) => setFilterStatut(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous statuts</option>
          {Object.entries(STATUT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
        >
          <option value="">Tous types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <span className="text-xs text-[var(--ccme-muted)]">{filtered.length} mission(s)</span>
        <button
          onClick={() => setShowForm(true)}
          className="ml-auto rounded-lg bg-[var(--ccme-primary)] px-4 py-2 text-sm font-medium text-white"
        >
          + Nouvelle mission
        </button>
      </div>

      {showForm && (
        <MissionForm
          clients={clients}
          modeles={modeles}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); router.refresh(); }}
        />
      )}

      <div className="rounded-xl border border-[var(--ccme-border)] bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Réf.</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Début</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Fin</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Statut</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Signature</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--ccme-muted)]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id} className="border-b border-[var(--ccme-border)] last:border-0 hover:bg-[var(--ccme-surface)]">
                <td className="px-4 py-2.5 font-mono text-xs">{m.reference}</td>
                <td className="px-4 py-2.5">
                  <Link href={`/admin/clients/${m.client_id}`} className="text-[var(--ccme-primary)] hover:underline text-xs">
                    {m.clients?.raison_sociale || m.clients?.name || `#${m.client_id}`}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-xs">{TYPE_LABELS[m.type_mission] || m.type_mission}</td>
                <td className="px-4 py-2.5 text-xs">{m.date_debut}</td>
                <td className="px-4 py-2.5 text-xs">{m.date_fin || "—"}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATUT_COLORS[m.statut] || ""}`}>
                    {STATUT_LABELS[m.statut] || m.statut}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs">{SIGNATURE_LABELS[m.statut_signature] || m.statut_signature}</td>
                <td className="px-4 py-2.5">
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleDuplicate(m)}
                      className="rounded border border-[var(--ccme-border)] px-2 py-0.5 text-xs hover:bg-[var(--ccme-surface)]"
                      title="Dupliquer"
                    >
                      Dupl.
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[var(--ccme-muted)]">
                  Aucune lettre de mission
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
