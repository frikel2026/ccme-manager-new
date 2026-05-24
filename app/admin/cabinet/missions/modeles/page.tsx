import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { MissionsModelesPage } from "@/components/missions/MissionsModelesPage";

export default async function ModelesPage() {
  let modeles: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("mission_modeles")
      .select("*")
      .eq("is_actif", true)
      .order("nom");
    modeles = data || [];
  }

  return <MissionsModelesPage modeles={modeles} />;
}
