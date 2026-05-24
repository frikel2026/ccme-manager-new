import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { CabinetSettingsClient } from "@/components/admin/CabinetSettingsClient";

export default async function SettingsPage() {
  let settings: Record<string, unknown> | null = null;

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("company_settings")
      .select("*")
      .limit(1)
      .single();
    settings = data;
  }

  return <CabinetSettingsClient settings={settings} />;
}
