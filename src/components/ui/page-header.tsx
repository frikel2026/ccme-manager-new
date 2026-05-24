"use client";

// src/components/ui/page-header.tsx
// En-tête de page premium — utilisez ce composant sur toutes vos pages

import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  actions?: ReactNode;
  className?: string;
  // Afficher un liseré de couleur en haut
  accent?: "gold" | "success" | "danger" | "warning" | "info" | "none";
}

const accentColors: Record<string, string> = {
  gold:    "from-amber-400/60 via-amber-300/30 to-transparent",
  success: "from-emerald-400/60 via-emerald-300/30 to-transparent",
  danger:  "from-red-400/60 via-red-300/30 to-transparent",
  warning: "from-yellow-400/60 via-yellow-300/30 to-transparent",
  info:    "from-blue-400/60 via-blue-300/30 to-transparent",
  none:    "",
};

export function PageHeader({
  title,
  description,
  badge,
  actions,
  className,
  accent = "gold",
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden",
        "bg-card border border-border rounded-xl",
        "px-6 py-5 mb-6",
        className
      )}
    >
      {/* Liseré de couleur en haut */}
      {accent !== "none" && (
        <div
          className={cn(
            "absolute top-0 left-0 right-0 h-0.5",
            "bg-gradient-to-r",
            accentColors[accent]
          )}
        />
      )}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {/* Badge optionnel */}
          {badge && (
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
              {badge}
            </p>
          )}

          {/* Titre */}
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground leading-tight">
            {title}
          </h1>

          {/* Description */}
          {description && (
            <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
              {description}
            </p>
          )}
        </div>

        {/* Actions */}
        {actions && (
          <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>
        )}
      </div>
    </div>
  );
}

// ── Variante compacte (pour les sous-sections) ─────────────────────────────
interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  description,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between mb-4", className)}>
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {description && (
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
