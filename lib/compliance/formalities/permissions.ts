import { hasHrPermission } from "@/lib/hr/permissions";

export function canViewAllFormalities(role: string): boolean {
  return (
    role === "super_admin" ||
    role === "admin" ||
    role === "manager" ||
    hasHrPermission(role, "hr.manage_team")
  );
}

export function canManageFormalities(role: string): boolean {
  return canViewAllFormalities(role) || hasHrPermission(role, "hr.manage_tasks");
}

export function formalitiesStaffScope(role: string, userId: string): string | null {
  if (canViewAllFormalities(role)) return null;
  return userId;
}
