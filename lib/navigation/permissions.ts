import type { BackOfficeRole } from "@/lib/auth/staff-roles";
import { isBackOfficeRole } from "@/lib/auth/staff-roles";
import type { NavRole } from "@/src/config/navigation";
import type { NavPermission, SidebarNavGroup, SidebarNavItem } from "./types";

const ROLE_NAV_PERMISSIONS: Record<BackOfficeRole, NavPermission[]> = {
  super_admin: [
    "nav.dashboard",
    "nav.clients",
    "nav.dossiers",
    "nav.legal",
    "nav.accounting",
    "nav.documents",
    "nav.finance",
    "nav.hr",
    "nav.admin",
  ],
  admin: [
    "nav.dashboard",
    "nav.clients",
    "nav.dossiers",
    "nav.legal",
    "nav.accounting",
    "nav.documents",
    "nav.finance",
    "nav.hr",
    "nav.admin",
  ],
  manager: [
    "nav.dashboard",
    "nav.clients",
    "nav.dossiers",
    "nav.legal",
    "nav.accounting",
    "nav.documents",
    "nav.finance",
    "nav.hr",
  ],
  accountant: [
    "nav.dashboard",
    "nav.clients",
    "nav.dossiers",
    "nav.accounting",
    "nav.documents",
    "nav.finance",
    "nav.hr",
  ],
  assistant: [
    "nav.dashboard",
    "nav.clients",
    "nav.dossiers",
    "nav.legal",
    "nav.documents",
    "nav.hr",
  ],
  viewer: ["nav.dashboard", "nav.clients", "nav.dossiers", "nav.documents"],
};

/** Mappe les rôles staff Supabase vers les rôles de navigation ERP (Clerk). */
export function mapStaffRoleToNavRole(role: BackOfficeRole): NavRole {
  switch (role) {
    case "super_admin":
    case "admin":
      return "admin";
    case "manager":
      return "directeur";
    case "accountant":
      return "comptable";
    case "assistant":
      return "employe";
    default:
      return "employe";
  }
}

export function getNavPermissionsForRole(role: string): NavPermission[] {
  if (!isBackOfficeRole(role)) return [];
  return ROLE_NAV_PERMISSIONS[role];
}

function canAccessByNavRole(staffRole: BackOfficeRole, navRoles?: NavRole[]): boolean {
  if (!navRoles?.length) return true;
  const mapped = mapStaffRoleToNavRole(staffRole);
  if (mapped === "admin") return navRoles.includes("admin");
  return navRoles.includes(mapped);
}

export function canAccessNavItem(role: string, item: SidebarNavItem): boolean {
  if (!isBackOfficeRole(role)) return false;

  if (item.roles && item.roles.length > 0 && !item.roles.includes(role)) {
    return false;
  }

  if (item.navRoles?.length && !canAccessByNavRole(role, item.navRoles)) {
    return false;
  }

  if (!item.permission) return true;

  const perms = getNavPermissionsForRole(role);
  return perms.includes(item.permission);
}

export function filterNavigationByRole(
  groups: SidebarNavGroup[],
  role: string
): SidebarNavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => canAccessNavItem(role, item)),
    }))
    .filter((group) => group.items.length > 0);
}
