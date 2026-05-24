import type { StaffProfileRow } from "@/lib/admin/staff-users";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export async function listStaffUsers(): Promise<StaffProfileRow[]> {
  if (!isSupabaseAdminConfigured()) {
    if (process.env.NODE_ENV === "development") {
      return [
        {
          id: "dev-bypass",
          first_name: "Dev",
          last_name: "Admin",
          email: "dev@ccme.local",
          role: "super_admin",
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ];
    }
    return [];
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_profiles")
    .select(
      "id, first_name, last_name, email, role, is_active, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data as StaffProfileRow[]) ?? [];
}
