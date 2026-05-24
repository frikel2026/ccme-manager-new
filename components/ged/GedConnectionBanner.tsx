import type { GedConnectionStatus } from "@/lib/ged/types";

type Props = {
  connection: GedConnectionStatus;
  error?: string | null;
};

export function GedConnectionBanner({ connection, error }: Props) {
  if (error) {
    return (
      <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-900">
        <strong className="font-semibold">Avertissement GED :</strong> {error}
      </div>
    );
  }

  if (connection.mode === "mock" && connection.reason === "demo_data") {
    return (
      <div className="mb-4 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-[var(--ccme-surface)] px-4 py-3 text-[12px] text-[var(--ccme-muted)]">
        Mode démonstration — configurez Supabase pour synchroniser le coffre documentaire.
      </div>
    );
  }

  if (connection.mode === "supabase" && !connection.tablesReady) {
    return (
      <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200 bg-amber-50 px-4 py-3 text-[12px] text-amber-900">
        Schéma GED non détecté. Exécutez{" "}
        <code className="rounded bg-white/80 px-1">999_activate_all_ccme_services.sql</code> dans Supabase.
      </div>
    );
  }

  return null;
}
