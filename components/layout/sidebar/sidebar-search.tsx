"use client";

import { Search } from "lucide-react";
import { useSidebarContext } from "./sidebar-context";
import { cn } from "@/lib/utils";

export function SidebarSearch() {
  const { collapsed, setCommandOpen } = useSidebarContext();

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="mx-auto flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] glass-sidebar-input text-[var(--sidebar-text-muted)] transition-all hover:border-[var(--sidebar-border-hover)] hover:text-[var(--sidebar-text)]"
        title="Recherche (⌘K)"
      >
        <Search className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setCommandOpen(true)}
      className={cn(
        "glass-sidebar-input flex w-full items-center gap-2 rounded-[var(--radius-md)] px-2.5 py-2 text-left transition-all",
        "hover:border-[var(--sidebar-border-hover)]"
      )}
    >
      <Search className="h-3.5 w-3.5 shrink-0 text-[var(--sidebar-text-dim)]" strokeWidth={1.5} />
      <span className="flex-1 text-[11px] font-medium text-[var(--sidebar-text-dim)]">
        Rechercher...
      </span>
      <kbd className="hidden rounded border border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] px-1 py-0.5 font-mono text-[9px] text-[var(--sidebar-text-dim)] sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}
