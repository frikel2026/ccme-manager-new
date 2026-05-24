"use client";

// src/components/layout/PageTopBar.tsx
// Barre supérieure de page — remplace le header actuel sur chaque page

import { ReactNode } from "react";
import { ThemeSelector } from "@/src/components/ui/theme-selector";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUser } from "@clerk/nextjs";

interface PageTopBarProps {
  badge?: string;    // "CCME"
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

export function PageTopBar({
  badge = "CCME",
  title,
  subtitle,
  actions,
  rightSlot,
  className,
}: PageTopBarProps) {
  const { user } = useUser();
  const cabinetName = (user?.publicMetadata?.cabinetName as string) || "Consulting Maghreb Expertise";

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        "bg-card border border-border rounded-2xl",
        "px-6 py-5 mb-5",
        className
      )}
    >
      {/* Liseré or en haut */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent" />

      <div className="flex items-start justify-between gap-4">
        {/* ── Gauche : badge + titre ──────────── */}
        <div className="min-w-0">
          {badge && (
            <div className="mb-1.5 flex items-center gap-1.5">
              <span className="inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-600 dark:text-amber-500">
                {badge}
              </p>
            </div>
          )}

          <h1 className="font-display text-[1.6rem] font-bold tracking-[-0.03em] text-foreground leading-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          )}

          {actions && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">{actions}</div>
          )}
        </div>

        {/* ── Droite : cabinet + thème + notifs ─ */}
        <div className="flex flex-col items-end gap-3 flex-shrink-0">
          {/* Contrôles thème */}
          <div className="flex items-center gap-2">
            <ThemeSelector />
            <NotificationBell />
          </div>

          {/* Nom du cabinet */}
          {rightSlot || (
            <div className="text-right">
              <p className="text-xs font-semibold text-foreground">{cabinetName}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">Espace cabinet</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Cloche de notification ───────────────────────────────────────────────────
function NotificationBell() {
  // À connecter à votre système de notifications
  const hasUnread = false;

  return (
    <button className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
      <Bell className="h-4 w-4" />
      {hasUnread && (
        <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500">
          <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-75" />
        </span>
      )}
    </button>
  );
}
