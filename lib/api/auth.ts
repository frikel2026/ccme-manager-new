import { getStaffSessionFromRequest, type StaffSession } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { checkBillingTablesReady } from "@/lib/billing/connection";
import { apiError } from "@/lib/api/response";

export type StaffAdminContext = {
  session: StaffSession;
  admin: ReturnType<typeof createAdminClient>;
};

export type StaffAdminUnconfiguredContext = {
  session: StaffSession;
  admin: null;
  unconfigured: true;
};

type StaffAdminConfiguredResult =
  | StaffAdminContext
  | { error: ReturnType<typeof apiError> };

type StaffAdminResult =
  | StaffAdminConfiguredResult
  | StaffAdminUnconfiguredContext;

export async function requireStaffAdminApi(
  options?: { allowUnconfigured?: false | undefined }
): Promise<StaffAdminConfiguredResult>;
export async function requireStaffAdminApi(
  options: { allowUnconfigured: true }
): Promise<StaffAdminResult>;
export async function requireStaffAdminApi(options?: {
  allowUnconfigured?: boolean;
}): Promise<StaffAdminResult> {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return { error: apiError("Non autorisé", 401, "unauthorized") };
  }
  if (!isSupabaseAdminConfigured()) {
    if (options?.allowUnconfigured) {
      return { session, admin: null, unconfigured: true };
    }
    return { error: apiError("Supabase non configuré", 503, "supabase_unconfigured") };
  }
  return { session, admin: createAdminClient() };
}

/** Alias explicite pour les routes admin générales. */
export const requireStaffApi = requireStaffAdminApi;

/** Auth staff + tables billing prêtes — réservé aux routes facturation. */
export async function requireBillingApi(): Promise<
  StaffAdminContext | { error: ReturnType<typeof apiError> }
> {
  const base = await requireStaffAdminApi();
  if ("error" in base) return base;
  if ("unconfigured" in base && base.unconfigured) {
    return { error: apiError("Supabase non configuré", 503, "supabase_unconfigured") };
  }

  const tablesReady = await checkBillingTablesReady();
  if (!tablesReady) {
    return {
      error: apiError(
        "Module facturation indisponible. Exécutez npm run db:activate-billing.",
        503,
        "billing_schema_missing"
      ),
    };
  }

  return { session: base.session, admin: base.admin! };
}

export function isStaffAdminCtx(
  ctx: StaffAdminResult
): ctx is StaffAdminContext {
  return !("error" in ctx) && !("unconfigured" in ctx);
}

export function isUnconfiguredCtx(
  ctx: StaffAdminResult
): ctx is StaffAdminUnconfiguredContext {
  return !("error" in ctx) && "unconfigured" in ctx && ctx.unconfigured === true;
}

export type { StaffAdminConfiguredResult, StaffAdminResult };
