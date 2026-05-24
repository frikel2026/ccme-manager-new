import type { NavItem } from "./types";
import { allSidebarItems } from "./navigation.config";

/**
 * Legacy flat nav — derived from enterprise sidebar config.
 * Preserved for scripts and backward compatibility.
 */
export const adminNavItems: NavItem[] = allSidebarItems
  .filter(
    (item, index, arr) => arr.findIndex((i) => i.href === item.href) === index
  )
  .map(({ href, label }) => ({ href, label }));
