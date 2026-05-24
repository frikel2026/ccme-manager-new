import { requireStaffAdminApi, isUnconfiguredCtx } from "@/lib/api/auth";
import type { StaffSession } from "@/lib/auth/require-staff";
import type { createAdminClient } from "@/lib/supabase/admin";

type ComptabiliteCtx =
  | { error: ReturnType<typeof import("@/lib/api/response").apiError> }
  | { unconfigured: true; session: StaffSession }
  | {
      unconfigured: false;
      session: StaffSession;
      admin: ReturnType<typeof createAdminClient>;
    };

/** Auth staff pour routes comptabilité — mock vide si Supabase absent. */
export async function requireComptabiliteApi(): Promise<ComptabiliteCtx> {
  const ctx = await requireStaffAdminApi({ allowUnconfigured: true });
  if ("error" in ctx) return { error: ctx.error };
  if (isUnconfiguredCtx(ctx)) {
    return { unconfigured: true, session: ctx.session };
  }
  return { unconfigured: false, session: ctx.session, admin: ctx.admin };
}
