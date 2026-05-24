import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { ClientNotificationsClient } from "@/components/clients/ClientNotificationsClient";
import Link from "next/link";

export default async function ClientNotificationsPage() {
  let notifications: Array<Record<string, unknown>> = [];

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from("client_notifications")
        .select("*, clients(id, raison_sociale, name)")
        .order("created_at", { ascending: false })
        .limit(100);
      notifications = data || [];
    } catch {
      // silently handle
    }
  }

  return (
    <PortalPage
      title="Notifications clients"
      description="Rappels, alertes documents manquants, échéances fiscales et sociales."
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
      <ClientNotificationsClient notifications={notifications} />
    </PortalPage>
  );
}
