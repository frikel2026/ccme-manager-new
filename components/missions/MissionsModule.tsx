"use client";

import { useState } from "react";
import { MissionsListTab } from "./MissionsListTab";
import { MissionsModelesTab } from "./MissionsModelesTab";
import { MissionsGenerationTab } from "./MissionsGenerationTab";

const TABS = [
  { id: "missions", label: "Missions" },
  { id: "modeles", label: "Modèles" },
  { id: "generation", label: "Génération IA" },
] as const;

type TabId = (typeof TABS)[number]["id"];

interface Props {
  missions: Array<Record<string, unknown>>;
  modeles: Array<Record<string, unknown>>;
  clients: Array<Record<string, unknown>>;
}

export function MissionsModule({ missions, modeles, clients }: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("missions");

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--ccme-heading)]">
          Lettres de Mission
        </h1>
        <p className="mt-1 text-sm text-[var(--ccme-muted)]">
          Gestion des mandats et lettres de mission du cabinet.
        </p>
      </div>

      <div className="border-b border-[var(--ccme-border)]">
        <nav className="flex gap-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 ${
                activeTab === tab.id
                  ? "border-[var(--ccme-primary)] text-[var(--ccme-primary)]"
                  : "border-transparent text-[var(--ccme-muted)] hover:text-[var(--ccme-heading)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === "missions" && (
        <MissionsListTab missions={missions} clients={clients} modeles={modeles} />
      )}
      {activeTab === "modeles" && (
        <MissionsModelesTab modeles={modeles} />
      )}
      {activeTab === "generation" && (
        <MissionsGenerationTab clients={clients} modeles={modeles} />
      )}
    </div>
  );
}
