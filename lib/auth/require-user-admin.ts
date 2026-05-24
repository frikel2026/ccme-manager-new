import type { StaffSession } from "@/lib/auth/require-staff";
import { canManageUsers } from "@/lib/auth/staff-roles";
import { isSupabasePublicConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
/**
 * Restricts access to /admin/users — super_admin and admin only.
 */
export async function requireUserAdmin(): Promise<StaffSession> {
  if (!isSupabasePublicConfigured()) {
    if (process.env.NODE_ENV === "development") {
      return {
        userId: "dev-bypass",
        email: "dev@ccme.local",
        role: "super_admin",
        organizationId: "00000000-0000-4000-8000-000000000001",
      };
    }
    redirect("/admin/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login?redirectTo=/admin/users");
  }

  const { data: staff, error } = await supabase
    .from("staff_profiles")
    .select("role, is_active, email, first_name, last_name")
    .eq("id", user.id)
    .single();

  if (error || !staff) {
    redirect("/admin/login?error=unauthorized");
  }

  if (!staff.is_active) {
    redirect("/admin/login?error=inactive");
  }

  if (!canManageUsers(staff.role)) {
    redirect("/admin/dashboard?error=user_management_denied");
  }

  return {
    userId: user.id,
    email: user.email ?? staff.email,
    role: staff.role,
    organizationId: null,
  };
}
