"use client";

// src/components/ui/theme-selector.tsx
// ThemeSelector premium — fonctionne sur TOUTES les pages (fix bug /ged)

import { useTheme } from "next-themes";
import { Sun, Moon, Monitor } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";

const themes = [
  { value: "light",  label: "Clair",   Icon: Sun },
  { value: "dark",   label: "Sombre",  Icon: Moon },
  { value: "system", label: "Système", Icon: Monitor },
] as const;

export function ThemeSelector({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Éviter l'hydration mismatch
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  if (compact) {
    // Version icône seule pour les espaces contraints
    const current = themes.find((t) => t.value === theme) ?? themes[2];
    const Icon = current.Icon;
    return (
      <button
        onClick={() => {
          const idx = themes.findIndex((t) => t.value === theme);
          setTheme(themes[(idx + 1) % themes.length].value);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        title={`Thème : ${current.label}`}
      >
        <Icon className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5">
      {themes.map(({ value, label, Icon }) => (
        <button
          key={value}
          onClick={() => setTheme(value)}
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-all",
            theme === value
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
