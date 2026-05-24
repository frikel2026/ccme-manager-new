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
}

interface Props {
  clients: Array<Record<string, unknown>>;
  modeles: Array<Record<string, unknown>>;
}

export function MissionsGenerationTab({ clients, modeles }: Props) {
  const router = useRouter();
  const [clientId, setClientId] = useState("");
  const [modeleId, setModeleId] = useState("");
  const [generated, setGenerated] = useState<{
    perimetre: string[];
    obligations_cabinet: string[];
    obligations_client: string[];
    honoraires: string;
    date_debut: string;
    signataire_cabinet: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedClient = clients.find((c) => String(c.id) === clientId);
  const selectedModele = (modeles as unknown as Modele[]).find((m) => m.id === modeleId);

  function handleGenerate() {
    if (!clientId || !modeleId || !selectedModele) return;

    const clientName = String(selectedClient?.raison_sociale || selectedClient?.name || "");

    const perimetre = [...(selectedModele.contenu_defaut?.perimetre || [])];
    const obligations_cabinet = [...(selectedModele.contenu_defaut?.obligations_cabinet || [])];
    const obligations_client = [...(selectedModele.contenu_defaut?.obligations_client || [])];

    obligations_client.push(
      `Le client (${clientName}) s'engage a fournir toute documentation necessaire dans les delais impartis.`
    );

    setGenerated({
      perimetre,
      obligations_cabinet,
      obligations_client,
      honoraires: selectedModele.honoraires_defaut
        ? String(selectedModele.honoraires_defaut)
        : "",
      date_debut: new Date().toISOString().split("T")[0],
      signataire_cabinet: "Consulting Maghreb Expertise",
    });
  }

  async function handleSave() {
    if (!generated || !clientId || !selectedModele) return;
    setSaving(true);

    const res = await fetch("/api/admin/cabinet/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: Number(clientId),
        type_mission: selectedModele.type_mission,
        modele_id: modeleId,
        date_debut: generated.date_debut,
        montant_honoraires_ht: generated.honoraires ? Number(generated.honoraires) : null,
        signataire_cabinet: generated.signataire_cabinet,
        contenu_json: {
          perimetre: generated.perimetre,
          obligations_cabinet: generated.obligations_cabinet,
          obligations_client: generated.obligations_client,
        },
      }),
    });

    const data = await res.json();
    setSaving(false);
    if (data.ok) {
      router.refresh();
      setGenerated(null);
      setClientId("");
      setModeleId("");
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--ccme-heading)]">
          Génération automatique de lettre de mission
        </h3>
        <p className="text-sm text-[var(--ccme-muted)]">
          Sélectionnez un client et un type de mission. Le système génère automatiquement la lettre
          complète selon le profil du client et le modèle choisi.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Client</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="">Sélectionner un client</option>
              {clients.map((c) => (
                <option key={String(c.id)} value={String(c.id)}>
                  {String(c.raison_sociale || c.name)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Modèle de mission</label>
            <select
              value={modeleId}
              onChange={(e) => setModeleId(e.target.value)}
              className="w-full rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm"
            >
              <option value="">Sélectionner un modèle</option>
              {(modeles as unknown as Modele[]).map((m) => (
                <option key={m.id} value={m.id}>{m.nom}</option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleGenerate}
          disabled={!clientId || !modeleId}
          className="rounded-lg bg-[var(--ccme-primary)] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Générer la lettre de mission
        </button>
      </div>

      {generated && (
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[var(--ccme-heading)]">
              Aperçu — Lettre de mission
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setGenerated(null)}
                className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
              >
                {saving ? "Enregistrement..." : "Valider et enregistrer"}
              </button>
            </div>
          </div>

          <div className="border border-[var(--ccme-border)] rounded-lg p-6 space-y-4 bg-[var(--ccme-surface)]">
            <div className="text-center border-b border-[var(--ccme-border)] pb-4">
              <h4 className="text-lg font-bold">LETTRE DE MISSION</h4>
              <p className="text-sm text-[var(--ccme-muted)]">
                Consulting Maghreb Expertise — {String(selectedClient?.raison_sociale || selectedClient?.name || "")}
              </p>
              <p className="text-xs text-[var(--ccme-muted)] mt-1">
                Type : {selectedModele?.nom} | Date : {generated.date_debut}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Honoraires HT (MAD/mois)</label>
              <input
                type="number"
                value={generated.honoraires}
                onChange={(e) => setGenerated({ ...generated, honoraires: e.target.value })}
                className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm w-48"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Date de début</label>
              <input
                type="date"
                value={generated.date_debut}
                onChange={(e) => setGenerated({ ...generated, date_debut: e.target.value })}
                className="rounded-lg border border-[var(--ccme-border)] px-3 py-2 text-sm w-48"
              />
            </div>

            <div>
              <h5 className="text-sm font-medium mb-2">Périmètre de la mission</h5>
              <ul className="space-y-1">
                {generated.perimetre.map((p, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-green-600 mt-0.5">•</span>
                    <input
                      value={p}
                      onChange={(e) => {
                        const next = [...generated.perimetre];
                        next[i] = e.target.value;
                        setGenerated({ ...generated, perimetre: next });
                      }}
                      className="flex-1 rounded border border-[var(--ccme-border)] px-2 py-1 text-sm"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h5 className="text-sm font-medium mb-2">Obligations du cabinet</h5>
              <ul className="space-y-1">
                {generated.obligations_cabinet.map((o, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <input
                      value={o}
                      onChange={(e) => {
                        const next = [...generated.obligations_cabinet];
                        next[i] = e.target.value;
                        setGenerated({ ...generated, obligations_cabinet: next });
                      }}
                      className="flex-1 rounded border border-[var(--ccme-border)] px-2 py-1 text-sm"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h5 className="text-sm font-medium mb-2">Obligations du client</h5>
              <ul className="space-y-1">
                {generated.obligations_client.map((o, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-amber-600 mt-0.5">•</span>
                    <input
                      value={o}
                      onChange={(e) => {
                        const next = [...generated.obligations_client];
                        next[i] = e.target.value;
                        setGenerated({ ...generated, obligations_client: next });
                      }}
                      className="flex-1 rounded border border-[var(--ccme-border)] px-2 py-1 text-sm"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-[var(--ccme-border)]">
              <div>
                <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Signataire cabinet</label>
                <input
                  value={generated.signataire_cabinet}
                  onChange={(e) => setGenerated({ ...generated, signataire_cabinet: e.target.value })}
                  className="w-full rounded border border-[var(--ccme-border)] px-2 py-1 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ccme-muted)] mb-1">Signataire client</label>
                <p className="text-sm pt-1">
                  {String(selectedClient?.raison_sociale || selectedClient?.name || "")}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
