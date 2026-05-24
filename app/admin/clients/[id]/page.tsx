import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import { ClientFileClient } from "@/components/clients/ClientFileClient";
import Link from "next/link";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ClientFilePage({ params }: Props) {
  const { id } = await params;

  if (!isSupabaseAdminConfigured()) return notFound();

  const admin = createAdminClient();

  const { data: client, error } = await admin
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !client) return notFound();

  const { data: billingSettings } = await admin
    .from("client_billing_settings")
    .select("*")
    .eq("client_id", id)
    .single();

  const { data: credentials } = await admin
    .from("client_portal_credentials")
    .select("id, portal_type, login, password_hint, portal_url, notes, authorization_confirmed, last_verified_at, created_at")
    .eq("client_id", id)
    .order("portal_type");

  const { data: extraFees } = await admin
    .from("client_extra_fees")
    .select("*")
    .eq("client_id", id)
    .order("fee_date", { ascending: false });

  const { data: invoices } = await admin
    .from("invoices")
    .select("id, number, document_type, status, issue_date, due_date, total, paid_amount, billing_source, billing_period_start, billing_period_end")
    .eq("client_id", id)
    .order("issue_date", { ascending: false })
    .limit(50);

  const { data: receipts } = await admin
    .from("payment_receipts")
    .select("id, receipt_number, payment_date, payment_method, amount_paid, remaining_amount, notes")
    .eq("client_id", id)
    .order("payment_date", { ascending: false })
    .limit(50);

  const { data: activeMission } = await admin
    .from("lettres_mission")
    .select("id, reference, type_mission, statut, date_debut, date_fin")
    .eq("client_id", id)
    .in("statut", ["brouillon", "envoyee", "signee"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <div className="ccme-fade-in-up px-4 py-6 lg:px-8 lg:py-8">
      <div className="mb-6 flex items-center gap-4">
        <Link
          href="/admin/clients"
          className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-xs hover:bg-[var(--ccme-surface)]"
        >
          ← Clients
        </Link>
        <h1 className="text-xl font-semibold">{client.raison_sociale || client.name}</h1>
        <div className="ml-auto flex items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${
            client.statut_client === "Actif" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
          }`}>
            {client.statut_client || "Actif"}
          </span>
          <Link
            href={`/admin/clients/${id}/edit`}
            className="rounded-lg border border-[var(--ccme-border)] px-3 py-1.5 text-xs hover:bg-[var(--ccme-surface)]"
          >
            Modifier
          </Link>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-3 rounded-xl border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-3">
        <span className="text-base">📄</span>
        {activeMission ? (
          <div className="flex flex-1 items-center justify-between">
            <span className="text-sm">
              Lettre de mission active : <strong>{activeMission.reference}</strong>
              <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-700">
                {activeMission.statut}
              </span>
            </span>
            <Link
              href={`/admin/cabinet/missions?client_id=${id}`}
              className="rounded-lg border border-[var(--ccme-border)] px-3 py-1 text-xs hover:bg-white"
            >
              Voir
            </Link>
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-between">
            <span className="text-sm text-[var(--ccme-muted)]">Aucune lettre de mission active</span>
            <Link
              href={`/admin/cabinet/missions?client_id=${id}`}
              className="rounded-lg bg-[var(--ccme-primary)] px-3 py-1 text-xs text-white"
            >
              Créer
            </Link>
          </div>
        )}
      </div>

      <ClientFileClient
        client={client}
        billingSettings={billingSettings}
        credentials={credentials || []}
        extraFees={extraFees || []}
        invoices={invoices || []}
        receipts={receipts || []}
      />
    </div>
  );
}
