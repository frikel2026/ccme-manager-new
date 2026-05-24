"use client";

import { useMemo } from "react";
import { filterNavigationByRole } from "@/lib/navigation/permissions";
import { sidebarNavigationGroups } from "@/lib/navigation/navigation.config";
import { isHrefActive } from "@/lib/navigation/route-match";
import type { SidebarNavItem } from "@/lib/navigation/types";
import { SidebarGroup, SidebarSectionLabel } from "./sidebar-group";
import { SidebarItem } from "./sidebar-item";
import { SidebarHeader } from "./sidebar-header";
import { SidebarFooter } from "./sidebar-footer";
import { useSidebarContext } from "./sidebar-context";

function resolveActiveItemId(
  pathname: string,
  searchParams: URLSearchParams,
  items: SidebarNavItem[]
): string | null {
  const withChildren: SidebarNavItem[] = [];
  for (const item of items) {
    withChildren.push(item);
    if (item.children) {
      for (const child of item.children) {
        withChildren.push({
          ...item,
          id: child.id,
          href: child.href,
          label: child.label,
        });
      }
    }
  }

  const sorted = [...withChildren].sort((a, b) => b.href.length - a.href.length);
  for (const item of sorted) {
    if (isHrefActive(pathname, searchParams, item.href)) {
      return item.id;
    }
  }
  return null;
}

export function Sidebar() {
  const {
    role,
    pathname,
    searchParams,
    collapsed,
    toggleGroup,
    isGroupOpen,
    pinned,
    pinnedItems,
    togglePin,
  } = useSidebarContext();

  const groups = useMemo(
    () => filterNavigationByRole(sidebarNavigationGroups, role),
    [role]
  );
  const allItems = groups.flatMap((g) => g.items);
  const activeId = resolveActiveItemId(pathname, searchParams, allItems);
  const isActive = (item: SidebarNavItem) => item.id === activeId;

  return (
    <aside
      style={{ width: collapsed ? 68 : 260 }}
      className="sidebar-root sticky top-0 z-40 flex h-screen shrink-0 flex-col bg-[var(--sidebar-bg)] text-[var(--sidebar-text)] shadow-[4px_0_32px_rgba(0,0,0,0.15)] transition-[width] duration-[240ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
    >
      <SidebarHeader />

      <nav className="executive-scroll flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3">
        {pinnedItems.length > 0 && (
          <div className="mb-1">
            <SidebarSectionLabel label="Épinglés" collapsed={collapsed} />
            <ul className="space-y-px">
              {pinnedItems.map((item) => (
                <SidebarItem
                  key={`pin-${item.id}`}
                  item={item}
                  active={isActive(item)}
                  collapsed={collapsed}
                  pinned
                  onTogglePin={() => togglePin(item.id)}
                  showPin={!collapsed}
                />
              ))}
            </ul>
          </div>
        )}

        {groups.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            collapsed={collapsed}
            isOpen={isGroupOpen(group.id)}
            onToggle={() => toggleGroup(group.id)}
            pinnedIds={pinned}
            onTogglePin={togglePin}
            isActiveItem={isActive}
          />
        ))}
      </nav>

      <SidebarFooter />
    </aside>
  );
}
