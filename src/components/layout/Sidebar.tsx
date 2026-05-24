"use client";

// Sidebar.tsx — CCME Manager Premium Sidebar
// Remplacez votre fichier src/components/layout/Sidebar.tsx

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { navItems, NAV_GROUPS, type BadgeCounts } from "@/src/config/dashboard-navigation";
import { ChevronLeft, ChevronRight, LogOut, Building2 } from "lucide-react";
import { useUser, useClerk } from "@clerk/nextjs";

// ─── Hook : charge les compteurs badge ──────────────────────────────────────
function useBadgeCounts(): BadgeCounts {
  const [counts, setCounts] = useState<BadgeCounts>({});

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/dashboard/badges", {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          setCounts(data);
        }
      } catch {
        // silencieux — les badges restent vides
      }
    };
    load();
    // Rafraîchir toutes les 2 minutes
    const interval = setInterval(load, 120_000);
    return () => clearInterval(interval);
  }, []);

  return counts;
}

// ─── Badge compteur ──────────────────────────────────────────────────────────
function NavBadge({ count }: { count?: number }) {
  if (!count || count === 0) return null;
  return (
    <span
      className={cn(
        "ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5",
        "text-[10px] font-bold leading-none",
        count > 0
          ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
          : "bg-muted text-muted-foreground"
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

// ─── Item de navigation ──────────────────────────────────────────────────────
function NavItem({
  item,
  isActive,
  badge,
  collapsed,
}: {
  item: (typeof navItems)[0];
  isActive: boolean;
  badge?: number;
  collapsed: boolean;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
        "transition-all duration-150",
        "hover:bg-white/10 dark:hover:bg-white/5",
        isActive
          ? "bg-amber-500/15 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400"
          : "text-slate-300 dark:text-slate-400 hover:text-white dark:hover:text-slate-200",
        collapsed && "justify-center px-2"
      )}
    >
      {/* Indicateur actif */}
      {isActive && (
        <span className="absolute left-0 top-1/2 h-6 w-0.5 -translate-y-1/2 rounded-r-full bg-amber-500 dark:bg-amber-400" />
      )}

      <Icon
        className={cn(
          "h-4 w-4 flex-shrink-0 transition-transform duration-150",
          isActive ? "text-amber-500 dark:text-amber-400" : "text-slate-400",
          !collapsed && "group-hover:scale-110"
        )}
      />

      {!collapsed && (
        <>
          <span className="flex-1 truncate">{item.label}</span>
          <NavBadge count={badge} />
        </>
      )}

      {/* Tooltip en mode collapsed */}
      {collapsed && (
        <div className="pointer-events-none absolute left-full ml-3 z-50 hidden group-hover:flex items-center">
          <div className="whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-white shadow-xl border border-white/10">
            {item.label}
            {badge ? (
              <span className="ml-2 text-red-400 font-bold">{badge}</span>
            ) : null}
          </div>
        </div>
      )}
    </Link>
  );
}

// ─── Sidebar principale ──────────────────────────────────────────────────────
export function Sidebar() {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();
  const badges = useBadgeCounts();
  const [collapsed, setCollapsed] = useState(false);

  // Grouper les items par groupe
  const grouped = NAV_GROUPS.map((group) => ({
    group,
    items: navItems.filter((item) => item.group === group),
  }));

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex flex-col",
        "bg-[var(--navy-900)] border-r border-white/[0.06]",
        "transition-all duration-300 ease-in-out",
        collapsed ? "w-[68px]" : "w-[260px]"
      )}
    >
      {/* ── Logo ─────────────────────────────────────── */}
      <div
        className={cn(
          "flex items-center gap-3 border-b border-white/[0.06] px-4 py-5",
          collapsed && "justify-center px-2"
        )}
      >
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/30">
          <Building2 className="h-5 w-5 text-amber-500" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white tracking-wide">
              CCME MANAGER
            </p>
            <p className="truncate text-[10px] text-slate-500 uppercase tracking-widest font-medium">
              Consulting Maghreb
            </p>
          </div>
        )}
      </div>

      {/* ── Navigation ───────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-4 scrollbar-none [&::-webkit-scrollbar]:hidden px-2">
        {grouped.map(({ group, items }) => (
          <div key={group} className="mb-4">
            {!collapsed && (
              <p className="mb-1.5 px-3 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-600">
                {group}
              </p>
            )}
            {collapsed && (
              <div className="mb-1 mx-auto h-px w-8 bg-white/10" />
            )}
            <div className="space-y-0.5">
              {items.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname === item.href ||
                      pathname.startsWith(item.href + "/");

                const badge = item.badgeKey
                  ? badges[item.badgeKey as keyof BadgeCounts]
                  : undefined;

                return (
                  <NavItem
                    key={item.href}
                    item={item}
                    isActive={isActive}
                    badge={badge}
                    collapsed={collapsed}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* ── Pied de sidebar ──────────────────────────── */}
      <div className="border-t border-white/[0.06] p-2 space-y-1">
        {/* Bouton collapse */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
            "text-slate-500 hover:bg-white/5 hover:text-slate-300",
            "transition-colors duration-150",
            collapsed && "justify-center px-2"
          )}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Réduire</span>
            </>
          )}
        </button>

        {/* Profil utilisateur */}
        {user && (
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5",
              "border border-white/[0.06] bg-white/[0.03]",
              collapsed && "justify-center px-2"
            )}
          >
            <div className="relative flex-shrink-0">
              <div className="h-7 w-7 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                <span className="text-[10px] font-bold text-amber-500 uppercase">
                  {user.firstName?.[0]}
                  {user.lastName?.[0]}
                </span>
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-500 border border-[var(--navy-900)]" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-300">
                  {user.firstName} {user.lastName}
                </p>
                <p className="truncate text-[10px] text-slate-600 capitalize">
                  {(user.publicMetadata?.role as string) || "owner"}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Déconnexion */}
        <button
          onClick={() => signOut()}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm",
            "text-slate-600 hover:bg-red-500/10 hover:text-red-400",
            "transition-colors duration-150",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span>Se déconnecter</span>}
        </button>
      </div>
    </aside>
  );
}
