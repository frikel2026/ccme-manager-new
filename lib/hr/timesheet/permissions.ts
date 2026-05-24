import { hasHrPermission, canManageHrTeam } from "@/lib/hr/permissions";

export function canManageTimesheets(role: string): boolean {
  return hasHrPermission(role, "hr.manage_timesheets");
}

/** Admin / super_admin : tout le cabinet */
export function canViewAllTimesheets(role: string): boolean {
  return role === "super_admin" || role === "admin";
}

/** Manager : équipe (manager_id) */
export function canViewTeamTimesheets(role: string): boolean {
  return role === "manager";
}

export function canSelectStaffOnTimesheet(role: string): boolean {
  return canViewAllTimesheets(role) || canViewTeamTimesheets(role);
}

export function canValidateTimesheets(role: string): boolean {
  return canManageHrTeam(role);
}

export function canEditPerformanceReviews(role: string): boolean {
  return canManageHrTeam(role);
}
