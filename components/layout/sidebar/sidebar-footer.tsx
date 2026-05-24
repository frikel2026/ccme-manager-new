"use client";

import Link from "next/link";
import {
  ChevronUp,
  LogOut,
  Settings,
  Sparkles,
} from "lucide-react";
import { useSidebarContext } from "./sidebar-context";
import { cn } from "@/lib/utils";

export function SidebarFooter() {
  const { collapsed, setCommandOpen } = useSidebarContext();

  return (
    <div className="shrink-0 border-t border-[var(--sidebar-border)] p-2.5">
      {/* Command palette shortcut */}
      {!collapsed && (
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="mb-2 flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-2.5 py-2 text-[11px] font-semibold text-[var(--sidebar-text-muted)] transition-all hover:bg-[var(--sidebar-glass)] hover:text-[var(--sidebar-text)]"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>Recherche rapide</span>
          <kbd className="ml-auto font-mono text-[9px] text-[var(--sidebar-text-dim)] bg-[var(--sidebar-glass)] px-1.5 py-0.5 rounded">
            ⌘K
          </kbd>
        </button>
      )}

      {collapsed && (
        <div className="flex justify-center mb-2">
          <button
            type="button"
            title="Commandes ⌘K"
            onClick={() => setCommandOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--sidebar-text-muted)] hover:bg-[var(--sidebar-glass)]"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}

      {/* User profile */}
      <div
        className={cn(
          "rounded-[var(--radius-md)] bg-[var(--sidebar-glass)] ring-1 ring-[var(--sidebar-border)]",
          collapsed ? "p-1.5" : "p-2"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2.5",
            collapsed && "justify-center"
          )}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-gradient-to-br from-[var(--sidebar-primary-light)] to-[var(--sidebar-bg)] text-[10px] font-bold text-[var(--sidebar-accent)] ring-1 ring-[var(--sidebar-border)]">
            EX
          </span>
          {!collapsed && (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-bold text-[var(--sidebar-text)]">
                  Executive Admin
                </p>
                <p className="truncate text-[10px] text-[var(--sidebar-text-dim)]">
                  Associé · CCME
                </p>
              </div>
              <ChevronUp className="h-3 w-3 shrink-0 text-[var(--sidebar-text-dim)]" strokeWidth={1.5} />
            </>
          )}
        </div>

        {!collapsed && (
          <div className="mt-2 flex gap-0.5 border-t border-[var(--sidebar-border)] pt-2">
            <Link
              href="/admin/settings"
              className="flex flex-1 items-center justify-center gap-1 rounded-[var(--radius-sm)] py-1.5 text-[10px] font-semibold text-[var(--sidebar-text-dim)] hover:bg-white/[0.04] hover:text-[var(--sidebar-text)]"
            >
              <Settings className="h-3 w-3" strokeWidth={1.5} />
              Paramètres
            </Link>
            <Link
              href="/admin/login"
              className="flex flex-1 items-center justify-center gap-1 rounded-[var(--radius-sm)] py-1.5 text-[10px] font-semibold text-[var(--sidebar-text-dim)] hover:bg-white/[0.04] hover:text-red-300/90"
            >
              <LogOut className="h-3 w-3" strokeWidth={1.5} />
              Quitter
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
