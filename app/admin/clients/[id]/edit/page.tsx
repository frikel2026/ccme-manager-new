import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import { PortalPage } from "@/components/templates/PortalPage";
import { ClientFormClient } from "@/components/clients/ClientFormClient";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditClientPage({ params }: Props) {
  const { id } = await params;

  if (!isSupabaseAdminConfigured()) return notFound();

  const admin = createAdminClient();
  const { data: client, error } = await admin
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !client) return notFound();

  return (
    <PortalPage
      title={`Modifier: ${client.raison_sociale || client.name}`}
      description="Modification des informations du client."
      hideHeader={false}
      actions={
        <div className="flex gap-2">
          <Link
            href={`/admin/clients/${id}`}
            className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
          >
            ← Fiche client
          </Link>
          <Link
            href="/admin/clients"
            className="rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-sm hover:bg-[var(--ccme-surface)]"
          >
            Liste clients
          </Link>
        </div>
      }
    >
      <ClientFormClient mode="edit" initialData={client} clientId={Number(id)} />
    </PortalPage>
  );
}
