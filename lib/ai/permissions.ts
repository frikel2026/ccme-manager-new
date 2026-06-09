import type { StaffSession } from "@/lib/auth/require-staff";
import {
  canManageDocumentBank,
  isBackOfficeRole,
  normalizeStaffRole,
} from "@/lib/auth/staff-roles";
import { getCopilotOrganizationId } from "./copilot-config";

export type CopilotActor = Pick<StaffSession, "userId" | "role" | "organizationId">;

export class CopilotAccessDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CopilotAccessDeniedError";
  }
}

export function resolveCopilotOrganizationId(actor: CopilotActor): string {
  return actor.organizationId?.trim() || getCopilotOrganizationId();
}

/** Tout collaborateur back-office actif peut utiliser le Copilot (Phase 1). */
export function canUseCopilot(actor: CopilotActor): boolean {
  return isBackOfficeRole(normalizeStaffRole(actor.role));
}

/** Ingestion / validation documents — super_admin, admin, manager. */
export function canIngestDocuments(role: string): boolean {
  return canManageDocumentBank(role);
}

export function canReadConversation(
  actor: CopilotActor,
  conversationUserId: string
): boolean {
  if (!canUseCopilot(actor)) return false;
  const role = normalizeStaffRole(actor.role);
  if (role === "super_admin" || role === "admin") return true;
  return actor.userId === conversationUserId;
}

/** Phase 1 : tout staff peut poser des questions avec contexte client. */
export function canAccessClientContext(_actor: CopilotActor, _clientId?: number): boolean {
  return true;
}

export function assertCopilotAccess(actor: CopilotActor): void {
  if (!canUseCopilot(actor)) {
    throw new CopilotAccessDeniedError(
      "Accès CCME Copilot réservé aux collaborateurs back-office actifs."
    );
  }
}

export function documentAllowedForRole(
  allowedRoles: string[] | null | undefined,
  role: string
): boolean {
  if (!allowedRoles?.length) return true;
  const normalized = normalizeStaffRole(role);
  return allowedRoles.some((r) => normalizeStaffRole(r) === normalized);
}

export function documentAllowedForUser(
  allowedUserIds: string[] | null | undefined,
  userId: string
): boolean {
  if (!allowedUserIds?.length) return true;
  return allowedUserIds.includes(userId);
}
