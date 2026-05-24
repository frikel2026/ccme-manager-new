"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ClientInfoTab } from "./tabs/ClientInfoTab";
import { ClientCredentialsTab } from "./tabs/ClientCredentialsTab";
import { ClientBillingTab } from "./tabs/ClientBillingTab";
import { ClientExtraFeesTab } from "./tabs/ClientExtraFeesTab";
import { ClientInvoicesTab } from "./tabs/ClientInvoicesTab";
import { ClientGenerateTab } from "./tabs/ClientGenerateTab";
import { ClientObligationsTab } from "./tabs/ClientObligationsTab";
import { ClientFormalitiesPanel } from "@/components/compliance/formalities/ClientFormalitiesPanel";
import { ClientTabs } from "./ClientTabs";
import type { ClientTabId } from "@/lib/clients/tabs-config";

interface Props {
  client: Record<string, unknown>;
  billingSettings: Record<string, unknown> | null;
  credentials: Array<Record<string, unknown>>;
  extraFees: Array<Record<string, unknown>>;
  invoices: Array<Record<string, unknown>>;
  receipts: Array<Record<string, unknown>>;
}

export function ClientFileClient({ client, billingSettings, credentials, extraFees, invoices, receipts }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as ClientTabId) || "general";
  const [tab, setTab] = useState<ClientTabId>(initialTab);

  function handleTabChange(next: ClientTabId) {
    setTab(next);
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", next);
    router.replace(`?${params.toString()}`, { scroll: false });
  }

  const clientId = String(client.id);

  return (
    <div>
      <ClientTabs activeTab={tab} onChange={handleTabChange} mode="detail" />

      {tab === "general" && <ClientInfoTab client={client} section="general" />}
      {tab === "legal" && <ClientInfoTab client={client} section="legal" />}
      {tab === "obligations" && (
        <div className="space-y-5">
          <ClientInfoTab client={client} section="fiscal" />
          <ClientObligationsTabWrapper clientId={clientId} />
          <ClientFormalitiesPanel clientId={clientId} />
        </div>
      )}
      {tab === "accounting" && <ClientInfoTab client={client} section="accounting" />}
      {tab === "representative" && <ClientInfoTab client={client} section="representative" />}
      {tab === "credentials" && <ClientCredentialsTab clientId={Number(client.id)} credentials={credentials} />}
      {tab === "billing" && (
        <div className="space-y-5">
          <ClientBillingTab clientId={Number(client.id)} settings={billingSettings} />
          <ClientGenerateTab clientId={Number(client.id)} clientName={String(client.raison_sociale || client.name)} settings={billingSettings} />
        </div>
      )}
      {tab === "extra" && <ClientExtraFeesTab clientId={Number(client.id)} fees={extraFees} />}
      {tab === "invoices" && <ClientInvoicesTab invoices={invoices} receipts={receipts} />}
      {tab === "documents" && <ClientDocumentsPlaceholder clientId={clientId} />}
      {tab === "crm" && <ClientCrmPlaceholder clientId={clientId} />}
    </div>
  );
}

function ClientObligationsTabWrapper({ clientId }: { clientId: string }) {
  const [initialCodes, setInitialCodes] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch(`/api/admin/clients/obligations?client_id=${clientId}`)
      .then((r) => r.json())
      .then((d) => { setInitialCodes(d.obligations || []); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, [clientId]);

  if (!loaded) {
    return <div className="py-8 text-center text-[13px] text-[var(--ccme-muted)]">Chargement des obligations...</div>;
  }

  return <ClientObligationsTab clientId={clientId} initialObligations={initialCodes} />;
}

function ClientDocumentsPlaceholder({ clientId }: { clientId: string }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-10 text-center">
      <h4 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Documents du client</h4>
      <p className="mt-2 text-[12px] text-[var(--ccme-muted)]">
        Ouvrez la GED pour consulter et déposer les pièces du dossier client.
      </p>
      <Link
        href={`/admin/ged?client=${clientId}`}
        className="mt-4 inline-block rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-[12px] font-medium hover:bg-[var(--ccme-surface)]"
      >
        Ouvrir la GED →
      </Link>
    </div>
  );
}

function ClientCrmPlaceholder({ clientId }: { clientId: string }) {
  return (
    <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-10 text-center">
      <h4 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Notes & CRM</h4>
      <p className="mt-2 text-[12px] text-[var(--ccme-muted)]">
        Suivi commercial, échanges et tâches associés à ce client.
      </p>
      <Link
        href={`/admin/clients/crm?client=${clientId}`}
        className="mt-4 inline-block rounded-lg border border-[var(--ccme-border)] px-4 py-2 text-[12px] font-medium hover:bg-[var(--ccme-surface)]"
      >
        Ouvrir le CRM →
      </Link>
    </div>
  );
}
