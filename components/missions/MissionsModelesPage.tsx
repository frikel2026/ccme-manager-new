"use client";

import { MissionsModelesTab } from "./MissionsModelesTab";

interface Props {
  modeles: Array<Record<string, unknown>>;
}

export function MissionsModelesPage({ modeles }: Props) {
  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ccme-heading)]">
          Modèles de lettres de mission
        </h1>
        <p className="mt-1 text-sm text-[var(--ccme-muted)]">
          Modèles préconfigurés par type de mission cabinet.
        </p>
      </div>
      <MissionsModelesTab modeles={modeles} />
    </div>
  );
}
