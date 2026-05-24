import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { MissionsModule } from "@/components/missions/MissionsModule";

export default async function MissionsPage() {
  let missions: Array<Record<string, unknown>> = [];
  let modeles: Array<Record<string, unknown>> = [];
  let clients: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    const admin = createAdminClient();

    const [mRes, modRes, cRes] = await Promise.all([
      admin
        .from("lettres_mission")
        .select("*, clients(id, raison_sociale, name), mission_modeles(id, nom)")
        .order("created_at", { ascending: false }),
      admin
        .from("mission_modeles")
        .select("*")
        .eq("is_actif", true)
        .order("nom"),
      admin
        .from("clients")
        .select("id, raison_sociale, name, statut_client")
        .order("raison_sociale"),
    ]);

    missions = mRes.data || [];
    modeles = modRes.data || [];
    clients = cRes.data || [];
  }

  return (
    <MissionsModule
      missions={missions}
      modeles={modeles}
      clients={clients}
    />
  );
}
