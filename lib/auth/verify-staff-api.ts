import { assertBackOfficeStaff } from "@/lib/auth/staff-roles";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ApiStaffContext = {
  userId: string;
  role: string;
  organizationId: string;
};

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

export async function verifyStaffApiAccess(
  supabase: SupabaseClient,
  userId: string
): Promise<ApiStaffContext | null> {
  const { data: staff } = await supabase
    .from("staff_profiles")
    .select("role, is_active, organization_id")
    .eq("id", userId)
    .maybeSingle();

  if (!assertBackOfficeStaff(staff)) {
    return null;
  }

  return {
    userId,
    role: staff.role,
    organizationId: staff.organization_id ?? DEFAULT_ORG_ID,
  };
}
