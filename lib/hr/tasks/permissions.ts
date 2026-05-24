import { hasHrPermission } from "@/lib/hr/permissions";

/** Voir toutes les tâches (équipe) */
export function canViewAllHrTasks(role: string): boolean {
  return (
    hasHrPermission(role, "hr.manage_tasks") &&
    (hasHrPermission(role, "hr.manage_team") ||
      role === "super_admin" ||
      role === "admin" ||
      role === "manager")
  );
}

/** Créer / modifier / supprimer / assigner */
export function canManageHrTasks(role: string): boolean {
  return hasHrPermission(role, "hr.manage_tasks");
}

/** Filtre assignation : collaborateurs voient surtout leurs tâches */
export function taskListStaffFilter(role: string, userId: string): string | null {
  if (canViewAllHrTasks(role)) return null;
  if (hasHrPermission(role, "hr.manage_tasks")) return userId;
  return userId;
}
