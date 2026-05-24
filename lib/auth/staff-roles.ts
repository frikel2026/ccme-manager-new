/** Back-office roles for CCME Manager staff_profiles */
export const BACK_OFFICE_ROLES = [
  "super_admin",
  "admin",
  "manager",
  "accountant",
  "assistant",
  "viewer",
] as const;

export type BackOfficeRole = (typeof BACK_OFFICE_ROLES)[number];

/** Roles allowed to manage users at /admin/users */
export const USER_MANAGEMENT_ROLES = ["super_admin", "admin"] as const;

export type UserManagementRole = (typeof USER_MANAGEMENT_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<BackOfficeRole, string> = {
  super_admin: "Super administrateur",
  admin: "Administrateur",
  manager: "Manager",
  accountant: "Comptable",
  assistant: "Assistant",
  viewer: "Lecteur",
};

export function isBackOfficeRole(role: string): role is BackOfficeRole {
  return (BACK_OFFICE_ROLES as readonly string[]).includes(role);
}

export function canManageUsers(role: string): role is UserManagementRole {
  return (USER_MANAGEMENT_ROLES as readonly string[]).includes(role);
}

export function staffFullName(firstName: string, lastName: string): string {
  return [firstName, lastName].filter(Boolean).join(" ").trim();
}

export function assertBackOfficeStaff(
  staff: { role: string; is_active: boolean } | null | undefined
): staff is { role: BackOfficeRole; is_active: true; email?: string } {
  if (!staff || !staff.is_active || !isBackOfficeRole(staff.role)) {
    return false;
  }
  return true;
}
