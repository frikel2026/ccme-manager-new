"use client";

import { MissionsGenerationTab } from "./MissionsGenerationTab";

interface Props {
  clients: Array<Record<string, unknown>>;
  modeles: Array<Record<string, unknown>>;
}

export function MissionsGenerationPage({ clients, modeles }: Props) {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ccme-heading)]">
          Génération IA — Lettres de mission
        </h1>
        <p className="mt-1 text-sm text-[var(--ccme-muted)]">
          Sélectionnez un client et un modèle pour générer automatiquement une lettre de mission.
        </p>
      </div>
      <MissionsGenerationTab clients={clients} modeles={modeles} />
    </div>
  );
}
