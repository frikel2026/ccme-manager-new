"use client";

import { CLIENT_TABS, type ClientTabId, type ClientTabMode } from "@/lib/clients/tabs-config";
import { cn } from "@/lib/utils";

type Props = {
  activeTab: ClientTabId;
  onChange: (tab: ClientTabId) => void;
  mode: ClientTabMode;
};

/**
 * Barre d'onglets unique pour les pages client : création, modification, fiche détail.
 * Tous les onglets sont accessibles partout pour offrir une expérience cohérente.
 */
export function ClientTabs({ activeTab, onChange }: Props) {
  return (
    <div className="mb-6 -mx-1 overflow-x-auto">
      <div className="flex min-w-max gap-0.5 border-b border-[var(--ccme-border)] px-1">
        {CLIENT_TABS.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={cn(
                "relative whitespace-nowrap px-4 py-2.5 text-[13px] font-medium transition-colors",
                isActive
                  ? "text-[var(--ccme-primary)]"
                  : "text-[var(--ccme-muted)] hover:text-[var(--ccme-primary)]",
              )}
            >
              {t.label}
              {isActive && (
                <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t bg-[var(--ccme-primary)]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
