import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { ClientCrmClient } from "@/components/clients/ClientCrmClient";
import Link from "next/link";

export default async function CrmPage() {
  let activities: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("client_crm_activities")
        .select("*, clients(id, raison_sociale, name)")
        .order("created_at", { ascending: false })
        .limit(100);
      activities = data || [];
    } catch {
      // silently handle
    }
  }

  return (
    <PortalPage
      title="CRM — Relation client"
      description="Suivi des activités commerciales, appels, réunions, opportunités et tâches clients."
      hideHeader={false}
      actions={
        <Link
          href="/admin/clients"
          className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
        >
          ← Clients
        </Link>
      }
    >
      <ClientCrmClient activities={activities} />
    </PortalPage>
  );
}
