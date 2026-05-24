"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { findGroupIdForPath } from "@/lib/navigation/build-sidebar-nav";
import { allSidebarItems, sidebarNavigationGroups } from "@/lib/navigation/navigation.config";
import { filterNavigationByRole } from "@/lib/navigation/permissions";
import { isHrefActive } from "@/lib/navigation/route-match";

const STORAGE_COLLAPSED = "ccme-sidebar-collapsed";
const STORAGE_GROUPS = "ccme-sidebar-groups";
const STORAGE_PINNED = "ccme-sidebar-pinned";
const STORAGE_RECENT = "ccme-sidebar-recent";
const STORAGE_THEME = "ccme-admin-theme";

const DEFAULT_PINNED = allSidebarItems
  .filter((i) => i.defaultPinned)
  .map((i) => i.id);

export function useSidebar(role = "super_admin") {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [pinned, setPinned] = useState<string[]>(DEFAULT_PINNED);
  const [recent, setRecent] = useState<string[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [searchQuery, setSearchQuery] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);

  const navGroups = useMemo(
    () => filterNavigationByRole(sidebarNavigationGroups, role),
    [role]
  );

  useEffect(() => {
    try {
      const c = localStorage.getItem(STORAGE_COLLAPSED);
      if (c !== null) setCollapsed(c === "true");
      const g = localStorage.getItem(STORAGE_GROUPS);
      if (g) {
        setOpenGroups(JSON.parse(g) as Record<string, boolean>);
      } else {
        const routeGroup = findGroupIdForPath(navGroups, pathname, searchParams);
        const defaultId = routeGroup ?? navGroups[0]?.id;
        if (defaultId) setOpenGroups({ [defaultId]: true });
      }
      const p = localStorage.getItem(STORAGE_PINNED);
      if (p) setPinned(JSON.parse(p) as string[]);
      const r = localStorage.getItem(STORAGE_RECENT);
      if (r) setRecent(JSON.parse(r) as string[]);
      const t = localStorage.getItem(STORAGE_THEME);
      if (t === "light" || t === "dark") setTheme(t);
    } catch {
      /* ignore */
    }
    // Hydratation locale uniquement au montage
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const item = allSidebarItems.find((i) =>
      isHrefActive(pathname, searchParams, i.href)
    );
    if (!item) return;

    setRecent((prev) => {
      const next = [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_RECENT, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, [pathname, searchParams]);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_COLLAPSED, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommandOpen(true);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        toggleCollapsed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleCollapsed]);

  const persistGroups = useCallback((next: Record<string, boolean>) => {
    try {
      localStorage.setItem(STORAGE_GROUPS, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  /** Un seul groupe ouvert à la fois */
  const toggleGroup = useCallback(
    (groupId: string) => {
      setOpenGroups((prev) => {
        const isOpen = Boolean(prev[groupId]);
        const next = isOpen ? {} : { [groupId]: true };
        persistGroups(next);
        return next;
      });
    },
    [persistGroups]
  );

  const openGroupExclusive = useCallback(
    (groupId: string) => {
      setOpenGroups((prev) => {
        if (prev[groupId]) return prev;
        const next = { [groupId]: true };
        persistGroups(next);
        return next;
      });
    },
    [persistGroups]
  );

  const isGroupOpen = useCallback(
    (groupId: string) => Boolean(openGroups[groupId]),
    [openGroups]
  );

  /** Ouvre le groupe de la route active uniquement lors d'une navigation */
  useEffect(() => {
    const groupId = findGroupIdForPath(navGroups, pathname, searchParams);
    if (groupId) openGroupExclusive(groupId);
  }, [pathname, searchParams, navGroups, openGroupExclusive]);

  const togglePin = useCallback((itemId: string) => {
    setPinned((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      try {
        localStorage.setItem(STORAGE_PINNED, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_THEME, next);
        document.documentElement.setAttribute("data-admin-theme", next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const pinnedItems = useMemo(
    () => allSidebarItems.filter((i) => pinned.includes(i.id)),
    [pinned]
  );

  const recentItems = useMemo(
    () =>
      recent
        .map((id) => allSidebarItems.find((i) => i.id === id))
        .filter(Boolean) as typeof allSidebarItems,
    [recent]
  );

  return {
    role,
    pathname,
    searchParams,
    collapsed,
    mobileOpen,
    setMobileOpen,
    toggleCollapsed,
    openGroups,
    toggleGroup,
    openGroupExclusive,
    isGroupOpen,
    pinned,
    pinnedItems,
    togglePin,
    recentItems,
    theme,
    toggleTheme,
    searchQuery,
    setSearchQuery,
    commandOpen,
    setCommandOpen,
  };
}

export type SidebarState = ReturnType<typeof useSidebar>;
