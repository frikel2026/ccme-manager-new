import type { BackOfficeRole } from "@/lib/auth/staff-roles";

/** HR module permission matrix */
export type HrPermission =
  | "hr.view"
  | "hr.manage_team"
  | "hr.manage_attendance"
  | "hr.manage_timesheets"
  | "hr.manage_tasks"
  | "hr.manage_leaves"
  | "hr.view_costs"
  | "hr.manage_payroll"
  | "hr.view_analytics"
  | "hr.use_ai_assistant";

const ROLE_PERMISSIONS: Record<BackOfficeRole, HrPermission[]> = {
  super_admin: [
    "hr.view",
    "hr.manage_team",
    "hr.manage_attendance",
    "hr.manage_timesheets",
    "hr.manage_tasks",
    "hr.manage_leaves",
    "hr.view_costs",
    "hr.manage_payroll",
    "hr.view_analytics",
    "hr.use_ai_assistant",
  ],
  admin: [
    "hr.view",
    "hr.manage_team",
    "hr.manage_attendance",
    "hr.manage_timesheets",
    "hr.manage_tasks",
    "hr.manage_leaves",
    "hr.view_costs",
    "hr.manage_payroll",
    "hr.view_analytics",
    "hr.use_ai_assistant",
  ],
  manager: [
    "hr.view",
    "hr.manage_team",
    "hr.manage_attendance",
    "hr.manage_timesheets",
    "hr.manage_tasks",
    "hr.manage_leaves",
    "hr.view_costs",
    "hr.view_analytics",
    "hr.use_ai_assistant",
  ],
  accountant: [
    "hr.view",
    "hr.manage_timesheets",
    "hr.manage_tasks",
    "hr.view_analytics",
  ],
  assistant: ["hr.view", "hr.manage_timesheets", "hr.manage_tasks"],
  viewer: ["hr.view"],
};

export function hasHrPermission(role: string, permission: HrPermission): boolean {
  if (!(role in ROLE_PERMISSIONS)) return false;
  return ROLE_PERMISSIONS[role as BackOfficeRole].includes(permission);
}

export function canManageHrTeam(role: string): boolean {
  return hasHrPermission(role, "hr.manage_team");
}

export function canViewHrCosts(role: string): boolean {
  return hasHrPermission(role, "hr.view_costs");
}

/** Salaires, RIB, CIN détaillé — admin, direction, paie */
export function canViewSensitiveHrData(role: string): boolean {
  if (hasHrPermission(role, "hr.manage_payroll")) return true;
  return role === "super_admin" || role === "admin" || role === "manager";
}

export function canEditSensitiveHrData(role: string): boolean {
  return canViewSensitiveHrData(role) && (canManageHrTeam(role) || hasHrPermission(role, "hr.manage_payroll"));
}

/** Paramétrage RH & Paie — admin, direction, responsable paie */
export function canManageHrReferentials(role: string): boolean {
  if (hasHrPermission(role, "hr.manage_payroll")) return true;
  return role === "super_admin" || role === "admin" || role === "manager";
}
