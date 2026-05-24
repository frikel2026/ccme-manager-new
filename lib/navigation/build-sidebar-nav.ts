import {
  NAVIGATION,
  type NavigationItem,
} from "@/src/config/navigation";
import { getNavIcon } from "./nav-icons";
import { inferSectionPermission } from "./nav-permissions";
import { isHrefActive } from "./route-match";
import type { NavPermission, SidebarNavGroup, SidebarNavItem } from "./types";

function slugify(label: string): string {
  return label
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function isVisible(item: NavigationItem): boolean {
  return item.status !== "hidden";
}

function toSidebarItem(
  item: NavigationItem,
  prefix: string,
  permission: NavPermission,
  fallbackIcon?: string
): SidebarNavItem | null {
  if (!isVisible(item)) return null;

  const id = `${prefix}-${slugify(item.label)}`;
  const nested = item.children?.filter(isVisible) ?? [];

  const children =
    nested.length > 0
      ? nested
          .filter((c) => c.href)
          .map((c) => ({
            id: `${id}-${slugify(c.label)}`,
            href: c.href!,
            label: c.label,
            badge: c.status === "beta" ? ("BETA" as const) : undefined,
          }))
      : undefined;

  const href =
    item.href ??
    children?.[0]?.href ??
    "/admin/dashboard";

  return {
    id,
    href,
    label: item.label,
    icon: getNavIcon(item.icon ?? fallbackIcon),
    permission,
    navRoles: item.roles,
    badge: item.status === "beta" ? "BETA" : undefined,
    keywords: [item.label, item.featureKey].filter(Boolean) as string[],
    children: children?.length ? children : undefined,
  };
}

function withInheritedRoles(
  item: NavigationItem,
  sectionRoles?: NavigationItem["roles"]
): NavigationItem {
  return {
    ...item,
    roles: item.roles ?? sectionRoles,
    children: item.children?.map((c) => withInheritedRoles(c, item.roles ?? sectionRoles)),
  };
}

function sectionItems(
  section: NavigationItem,
  permission: NavPermission
): SidebarNavItem[] {
  const groupId = slugify(section.label);

  if (section.href && !section.children?.length) {
    const single = toSidebarItem(
      withInheritedRoles(section, section.roles),
      groupId,
      permission,
      section.icon
    );
    return single ? [single] : [];
  }

  return (section.children ?? [])
    .map((child) =>
      toSidebarItem(
        withInheritedRoles(child, section.roles),
        groupId,
        permission,
        section.icon
      )
    )
    .filter((item): item is SidebarNavItem => item !== null);
}

/** Construit les groupes sidebar admin depuis src/config/navigation.ts */
export function buildSidebarNavigation(): SidebarNavGroup[] {
  return NAVIGATION.filter(isVisible).map((section, index) => {
    const permission = inferSectionPermission(section.label);
    const items = sectionItems(section, permission);

    return {
      id: slugify(section.label),
      label: section.label,
      icon: getNavIcon(section.icon),
      defaultOpen: index === 0,
      collapsible: true,
      items,
    };
  });
}

export function flattenNavItems(groups: SidebarNavGroup[]): SidebarNavItem[] {
  return groups.flatMap((g) => g.items);
}

export function findGroupIdForPath(
  groups: SidebarNavGroup[],
  pathname: string,
  searchParams: URLSearchParams
): string | null {
  for (const group of groups) {
    for (const item of group.items) {
      if (isHrefActive(pathname, searchParams, item.href)) return group.id;
      if (item.children?.some((c) => isHrefActive(pathname, searchParams, c.href))) {
        return group.id;
      }
    }
  }
  return null;
}
