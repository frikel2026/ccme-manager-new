import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { MissionsGenerationPage } from "@/components/missions/MissionsGenerationPage";

export default async function GenerationPage() {
  let modeles: Array<Record<string, unknown>> = [];
  let clients: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();
    const [modRes, cRes] = await Promise.all([
      admin.from("mission_modeles").select("*").eq("is_actif", true).order("nom"),
      admin.from("clients").select("id, raison_sociale, name, statut_client").order("raison_sociale"),
    ]);
    modeles = modRes.data || [];
    clients = cRes.data || [];
  }

  return <MissionsGenerationPage clients={clients} modeles={modeles} />;
}
