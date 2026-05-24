import type { BillingConnectionStatus } from "@/lib/billing/connection";

type Props = {
  connection: BillingConnectionStatus;
};

export function BillingConnectionBanner({ connection }: Props) {
  if (connection.mode === "supabase" && connection.tablesReady) {
    return null;
  }

  if (connection.mode === "mock" && connection.reason === "unconfigured") {
    return (
      <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-900">
        Supabase non configuré — données de démonstration. Ajoutez{" "}
        <code className="font-mono text-[11px]">SUPABASE_URL</code> et{" "}
        <code className="font-mono text-[11px]">SUPABASE_SERVICE_ROLE_KEY</code> dans{" "}
        <code className="font-mono text-[11px]">.env.local</code>.
      </div>
    );
  }

  return (
    <div className="mb-4 rounded-[var(--radius-md)] border border-sky-200/80 bg-sky-50/80 px-4 py-3 text-[12px] text-sky-900">
      Tables Facturation non activées — exécutez{" "}
      <code className="font-mono text-[11px]">npm run db:activate-billing</code> (ou collez{" "}
      <code className="font-mono text-[11px]">supabase/022_billing_module.sql</code> dans l&apos;éditeur SQL
      Supabase), puis <code className="font-mono text-[11px]">npm run db:seed-billing</code> pour des données
      initiales.
    </div>
  );
}
