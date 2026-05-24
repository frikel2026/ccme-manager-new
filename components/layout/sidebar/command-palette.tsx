"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search } from "lucide-react";
import { useSidebarContext } from "./sidebar-context";
import { filterNavigationByRole } from "@/lib/navigation/permissions";
import { sidebarNavigationGroups } from "@/lib/navigation/navigation.config";
import {
  buildGlobalSearchIndex,
  filterGlobalSearch,
  SEARCH_CATEGORY_LABELS,
  type GlobalSearchResult,
} from "@/lib/erp/global-search";
import { cn } from "@/lib/utils";

export function CommandPalette() {
  const router = useRouter();
  const { commandOpen, setCommandOpen, role, recentItems } = useSidebarContext();
  const [query, setQuery] = useState("");

  const globalIndex = useMemo(() => buildGlobalSearchIndex(), []);

  const navItems = useMemo(() => {
    const groups = filterNavigationByRole(sidebarNavigationGroups, role);
    return groups.flatMap((g) => g.items);
  }, [role]);

  const globalResults = useMemo(() => filterGlobalSearch(query, globalIndex), [query, globalIndex]);

  const grouped = useMemo(() => {
    const map = new Map<string, GlobalSearchResult[]>();
    for (const r of globalResults) {
      const list = map.get(r.category) ?? [];
      list.push(r);
      map.set(r.category, list);
    }
    return map;
  }, [globalResults]);

  useEffect(() => {
    if (!commandOpen) setQuery("");
  }, [commandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const navigate = (href: string) => {
    setCommandOpen(false);
    router.push(href);
  };

  return (
    <AnimatePresence>
      {commandOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[var(--ccme-primary)]/40 backdrop-blur-md"
            onClick={() => setCommandOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed left-1/2 top-[10%] z-[101] w-[min(600px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ccme-border-strong)] bg-[var(--ccme-surface-elevated)] shadow-[var(--shadow-executive)]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--ccme-border)] px-4 py-3.5">
              <Search className="h-5 w-5 text-[var(--ccme-accent)]" strokeWidth={1.5} />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Clients, factures, obligations, modules..."
                className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--ccme-muted-light)]"
              />
              <kbd className="rounded border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ccme-muted)]">
                ESC
              </kbd>
            </div>
            <div className="max-h-[min(440px,55vh)] overflow-y-auto p-2 executive-scroll">
              {!query && recentItems.length > 0 && (
                <>
                  <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ccme-muted)]">
                    Récents
                  </p>
                  {recentItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={`recent-${item.id}`}
                        type="button"
                        onClick={() => navigate(item.href)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-[var(--ccme-surface)]"
                      >
                        <Icon className="h-4 w-4 text-[var(--ccme-accent)]" />
                        <span className="font-medium text-[var(--ccme-primary)]">{item.label}</span>
                      </button>
                    );
                  })}
                </>
              )}

              {!query && (
                <>
                  <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ccme-muted)]">
                    Modules ({navItems.length})
                  </p>
                  {navItems.slice(0, 8).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => navigate(item.href)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--ccme-surface)]"
                      >
                        <Icon className="h-4 w-4 text-[var(--ccme-primary)]" />
                        <span className="font-medium text-[var(--ccme-primary)]">{item.label}</span>
                      </button>
                    );
                  })}
                </>
              )}

              {query &&
                Array.from(grouped.entries()).map(([category, items]) => (
                  <div key={category}>
                    <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ccme-muted)]">
                      {SEARCH_CATEGORY_LABELS[category as GlobalSearchResult["category"]]} ({items.length})
                    </p>
                    {items.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => navigate(r.href)}
                        className={cn(
                          "flex w-full flex-col rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[var(--ccme-surface)]"
                        )}
                      >
                        <span className="text-[13px] font-semibold text-[var(--ccme-primary)]">{r.label}</span>
                        {r.subtitle && (
                          <span className="text-[11px] text-[var(--ccme-muted)]">{r.subtitle}</span>
                        )}
                      </button>
                    ))}
                  </div>
                ))}

              {query && globalResults.length === 0 && (
                <p className="px-3 py-8 text-center text-sm text-[var(--ccme-muted)]">Aucun résultat</p>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
