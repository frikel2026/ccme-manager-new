"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bot,
  Calendar,
  CheckSquare,
  ChevronRight,
  Search,
} from "lucide-react";
import { allSidebarItems } from "@/lib/navigation/navigation.config";
import { getUnreadNotificationCount } from "@/lib/erp/notifications";
import { MobileSidebarTrigger } from "@/components/layout/sidebar/mobile-sidebar-trigger";
import { useSidebarContext } from "@/components/layout/sidebar/sidebar-context";
import { cn } from "@/lib/utils";
import { useCopilot } from "@/components/ai/copilot-context";

function usePageMeta(pathname: string) {
  return useMemo(() => {
    const sorted = [...allSidebarItems].sort((a, b) => b.href.length - a.href.length);
    const match = sorted.find(
      (item) =>
        pathname === item.href ||
        (item.href !== "/admin/dashboard" && pathname.startsWith(`${item.href}/`))
    );
    const segments = pathname.replace("/admin/", "").split("/").filter(Boolean);
    const section =
      segments.length > 0
        ? segments[0].replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
        : "Dashboard";

    return {
      title: match?.label ?? section,
      module: match ? section : "Administration",
    };
  }, [pathname]);
}

export function AdminTopbar() {
  const pathname = usePathname();
  const { setCommandOpen } = useSidebarContext();
  const { toggle: toggleCopilot } = useCopilot();
  const { title, module } = usePageMeta(pathname);
  const unreadCount = getUnreadNotificationCount();

  return (
    <header className="glass-panel sticky top-0 z-30 flex h-[var(--topbar-height)] shrink-0 items-center gap-4 border-b border-[var(--ccme-border)] px-5 shadow-[0_1px_0_rgba(196,165,116,0.12)] lg:px-8">
      <MobileSidebarTrigger />

      {/* Left: breadcrumb + title */}
      <div className="hidden min-w-0 flex-1 md:block">
        <nav className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ccme-muted-light)]">
          <Link href="/admin/dashboard" className="transition-colors hover:text-[var(--ccme-primary)]">
            CCME
          </Link>
          <ChevronRight className="h-3 w-3 opacity-40" strokeWidth={1.5} />
          <span>{module}</span>
          {title !== module && (
            <>
              <ChevronRight className="h-3 w-3 opacity-40" strokeWidth={1.5} />
              <span className="text-[var(--ccme-muted)]">{title}</span>
            </>
          )}
        </nav>
        <h1
          key={title}
          className="ccme-fade-in-up-sm mt-0.5 truncate text-[16px] font-semibold tracking-[-0.01em] text-[var(--ccme-primary)]"
        >
          {title}
        </h1>
      </div>

      <div className="min-w-0 flex-1 md:hidden">
        <p className="truncate text-[15px] font-semibold text-[var(--ccme-primary)]">{title}</p>
      </div>

      {/* Center: global search */}
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className={cn(
          "hidden max-w-lg flex-1 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white/70 px-3.5 py-2.5 transition-all lg:flex",
          "hover:border-[var(--ccme-border-strong)] hover:bg-white hover:shadow-[var(--shadow-card)]"
        )}
      >
        <Search className="h-4 w-4 text-[var(--ccme-muted-light)]" strokeWidth={1.5} />
        <span className="flex-1 text-left text-[13px] text-[var(--ccme-muted-light)]">
          Recherche rapide...
        </span>
        <kbd className="rounded-md border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--ccme-muted-light)]">
          ⌘K
        </kbd>
      </button>

      {/* Right: actions */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ccme-muted)] transition-colors hover:bg-white hover:text-[var(--ccme-primary)] lg:hidden"
          aria-label="Rechercher"
        >
          <Search className="h-4 w-4" strokeWidth={1.5} />
        </button>

        <Link
          href="/admin/obligations-formalites"
          className="hidden h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ccme-muted)] transition-colors hover:bg-white hover:text-[var(--ccme-primary)] sm:flex"
          title="Obligations & Formalités"
        >
          <CheckSquare className="h-4 w-4" strokeWidth={1.5} />
        </Link>

        <Link
          href="/admin/calendrier-fiscal"
          className="hidden h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ccme-muted)] transition-colors hover:bg-white hover:text-[var(--ccme-primary)] sm:flex"
          title="Calendrier"
        >
          <Calendar className="h-4 w-4" strokeWidth={1.5} />
        </Link>

        <button
          type="button"
          onClick={toggleCopilot}
          className="hidden h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-2.5 text-[11px] font-semibold text-[var(--ccme-primary)] transition-all hover:border-[var(--ccme-accent)]/30 hover:shadow-sm md:flex"
          title="CCME Copilot"
        >
          <Bot className="h-3.5 w-3.5 text-[var(--ccme-teal)]" strokeWidth={1.5} />
          <span className="hidden lg:inline">Copilot</span>
        </button>

        <Link
          href="/admin/notifications"
          className="relative flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--ccme-muted)] transition-colors hover:bg-white hover:text-[var(--ccme-primary)]"
          title="Notifications"
        >
          <Bell className="h-4 w-4" strokeWidth={1.5} />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ccme-accent)] px-0.5 text-[8px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </Link>

        <div className="ml-1 hidden h-6 w-px bg-[var(--ccme-border)] sm:block" />

        <button
          type="button"
          className="flex items-center gap-2 rounded-[var(--radius-md)] py-1 pl-1 pr-2 transition-colors hover:bg-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-gradient-to-br from-[var(--ccme-primary)] to-[var(--ccme-primary-light)] text-[10px] font-semibold text-white ring-1 ring-[var(--ccme-border)]">
            EX
          </span>
          <span className="hidden text-left lg:block">
            <span className="block text-[11px] font-semibold text-[var(--ccme-primary)]">
              Executive
            </span>
            <span className="block text-[10px] text-[var(--ccme-muted-light)]">Associé</span>
          </span>
        </button>
      </div>
    </header>
  );
}
