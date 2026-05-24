import { PortalPage } from "@/components/templates/PortalPage";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { ClientsListClient } from "@/components/clients/ClientsListClient";
import Link from "next/link";

export default async function ClientsPage() {
  let clients: Array<Record<string, unknown>> = [];
  let obligationsByClient: Record<string, string[]> = {};
  let connected = false;

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("clients")
        .select("id, raison_sociale, name, ice, if_fiscal, rc, cnss, ville, telephone, email, statut, has_active_billing, honoraires_mensuels, billing_frequency, client_code, forme_juridique, tp, patente")
        .order("raison_sociale")
        .limit(500);

      if (error) {
        console.error("[clients/page] select failed:", error.message);
      } else {
        clients = data || [];
      }

      const { data: obligations } = await admin
        .from("client_obligations")
        .select("client_id, obligation_code")
        .eq("enabled", true);

      if (obligations) {
        for (const row of obligations as Array<{ client_id: number; obligation_code: string }>) {
          const k = String(row.client_id);
          if (!obligationsByClient[k]) obligationsByClient[k] = [];
          obligationsByClient[k].push(row.obligation_code);
        }
      }

      connected = true;
    } catch {
      connected = false;
    }
  }

  return (
    <PortalPage
      title="Clients"
      description="Gestion du portefeuille clients — Consulting Maghreb Expertise"
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/clients/new" className="btn-primary">
            + Nouveau client
          </Link>
          <Link href="/admin/clients/import" className="btn-secondary">
            Import Excel
          </Link>
          <Link href="/admin/clients/facturation-masse" className="btn-secondary">
            Facturation en masse
          </Link>
        </div>
      }
      hideHeader={false}
    >
      {!connected && (
        <div className="rounded-[var(--radius-md)] border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-800">
          Supabase non connecté. Vérifiez la configuration.
        </div>
      )}
      {connected && <ClientsListClient clients={clients} obligationsByClient={obligationsByClient} />}
    </PortalPage>
  );
}
