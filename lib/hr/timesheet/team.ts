import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  canManageTimesheets,
  canViewAllTimesheets,
  canViewTeamTimesheets,
} from "./permissions";

export type TimesheetAccessScope = {
  mode: "all" | "team" | "self";
  staffIds: string[] | null;
  userId: string;
  role: string;
};

/** Détermine quels collaborateurs sont visibles pour la session courante. */
export async function resolveTimesheetAccess(
  userId: string,
  role: string
): Promise<TimesheetAccessScope> {
  if (!canManageTimesheets(role)) {
    return { mode: "self", staffIds: [userId], userId, role };
  }
  if (canViewAllTimesheets(role)) {
    return { mode: "all", staffIds: null, userId, role };
  }
  if (canViewTeamTimesheets(role)) {
    const teamIds = await loadTeamMemberIds(userId);
    return { mode: "team", staffIds: teamIds.length > 0 ? teamIds : [userId], userId, role };
  }
  return { mode: "self", staffIds: [userId], userId, role };
}

export async function loadTeamMemberIds(managerId: string): Promise<string[]> {
  if (!isSupabaseAdminConfigured()) return [managerId];
  const admin = createAdminClient();
  const { data } = await admin
    .from("staff_profiles")
    .select("id")
    .eq("manager_id", managerId)
    .eq("is_active", true);
  const ids = (data ?? []).map((r) => r.id as string);
  return [managerId, ...ids];
}

export function canAccessStaff(scope: TimesheetAccessScope, staffId: string): boolean {
  if (scope.mode === "all") return true;
  return scope.staffIds?.includes(staffId) ?? staffId === scope.userId;
}
