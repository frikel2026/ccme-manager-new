import {
  buildSidebarNavigation,
  flattenNavItems,
} from "./build-sidebar-nav";
import type { SidebarNavGroup, SidebarNavItem, SidebarWorkspace } from "./types";

export const SIDEBAR_WORKSPACES: SidebarWorkspace[] = [
  { id: "cabinet", label: "Cabinet CCME", shortLabel: "CCME" },
  { id: "fiduciaire", label: "Fiduciaire — Casablanca", shortLabel: "FID" },
];

export const sidebarNavigationGroups: SidebarNavGroup[] = buildSidebarNavigation();

export { flattenNavItems };

export const allSidebarItems: SidebarNavItem[] = flattenNavItems(sidebarNavigationGroups);
