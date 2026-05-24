import type { LucideIcon } from "lucide-react";
import type { BackOfficeRole } from "@/lib/auth/staff-roles";
import type { NavRole } from "@/src/config/navigation";

export type NavItem = {
  href: string;
  label: string;
};

export type NavGroup = {
  label: string;
  href: string;
  items?: NavItem[];
};

/** Enterprise sidebar navigation */
export type NavPermission =
  | "nav.dashboard"
  | "nav.clients"
  | "nav.dossiers"
  | "nav.legal"
  | "nav.accounting"
  | "nav.documents"
  | "nav.finance"
  | "nav.hr"
  | "nav.admin";

export type SidebarNavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
  permission?: NavPermission;
  /** Rôles staff legacy (optionnel) */
  roles?: BackOfficeRole[];
  /** Rôles ERP (admin / directeur / comptable / juridique / rh / employe / client) */
  navRoles?: NavRole[];
  keywords?: string[];
  /** Pin by default for new users */
  defaultPinned?: boolean;
  /** If true, item appears only in Épinglés section and not in its sidebar group */
  pinnedOnly?: boolean;
  /** Sub-items for expandable nav sections */
  children?: { id: string; href: string; label: string; badge?: string }[];
};

export type SidebarNavGroup = {
  id: string;
  label: string;
  icon?: LucideIcon;
  collapsible?: boolean;
  defaultOpen?: boolean;
  items: SidebarNavItem[];
};

export type SidebarWorkspace = {
  id: string;
  label: string;
  shortLabel: string;
};
