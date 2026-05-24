import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { mockDossiers } from "@/lib/mock/data";
import { getOperationLabel } from "@/lib/legal-erp/taxonomy";

export const dynamic = "force-dynamic";

type DossierRow = {
  id: string;
  reference: string | null;
  title: string;
  status: string;
  operation_code: string | null;
  operation_subtype_code: string | null;
  legal_form_code: string | null;
  client_id: string | null;
  created_at: string;
};

async function loadDossiers(): Promise<{
  rows: DossierRow[];
  clientsById: Record<string, string>;
  source: "supabase" | "mock";
  error: string | null;
}> {
  if (!isSupabaseAdminConfigured()) {
    return { rows: [], clientsById: {}, source: "mock", error: null };
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("dossiers")
      .select(
        "id, reference, title, status, operation_code, operation_subtype_code, legal_form_code, client_id, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return {
        rows: [],
        clientsById: {},
        source: "mock",
        error: error.message,
      };
    }

    const clientIds = Array.from(
      new Set((data ?? []).map((d) => d.client_id).filter((id): id is string => !!id))
    );
    const clientsById: Record<string, string> = {};
    if (clientIds.length > 0) {
      const { data: clients } = await admin
        .from("clients")
        .select("id, name")
        .in("id", clientIds);
      for (const c of clients ?? []) {
        clientsById[c.id] = c.name;
      }
    }

    return {
      rows: (data ?? []) as DossierRow[],
      clientsById,
      source: "supabase",
      error: null,
    };
  } catch (e) {
    return {
      rows: [],
      clientsById: {},
      source: "mock",
      error: e instanceof Error ? e.message : "Erreur Supabase",
    };
  }
}

export default async function Page() {
  const { rows, clientsById, source, error } = await loadDossiers();
  const hasData = rows.length > 0;

  return (
    <PortalPage
      title="Dossiers"
      description="Suivi de tous les dossiers — création, modification et opérations juridiques."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Lecture Supabase impossible : {error}
        </div>
      )}
      {!hasData && source === "mock" && (
        <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          Supabase non configuré — affichage des données de démonstration. Appliquez la
          migration <code>999_activate_modification_services.sql</code> et créez quelques
          dossiers pour voir les données réelles.
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Réf.</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Client</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Type</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {hasData
              ? rows.map((d) => {
                  const opLabel = d.operation_code
                    ? getOperationLabel(d.operation_code)
                    : "—";
                  const subLabel = d.operation_subtype_code
                    ? ` · ${d.operation_subtype_code}`
                    : "";
                  return (
                    <tr key={d.id} className="border-b border-[var(--ccme-border)] last:border-0">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[var(--ccme-primary)]">
                        <Link
                          href={`/admin/dossiers/${d.id}`}
                          className="hover:underline"
                        >
                          {d.reference ?? d.id.slice(0, 8)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        {d.client_id ? clientsById[d.client_id] ?? "—" : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[var(--ccme-primary)]">{opLabel}</span>
                        <span className="text-[var(--ccme-muted)]">{subLabel}</span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={statusLabel(d.status)}
                          variant={statusToVariant(d.status)}
                        />
                      </td>
                    </tr>
                  );
                })
              : mockDossiers.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--ccme-border)] last:border-0 opacity-70">
                    <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{d.ref}</td>
                    <td className="px-4 py-3">{d.clientName}</td>
                    <td className="px-4 py-3">{d.type}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={statusLabel(d.status)}
                        variant={statusToVariant(d.status)}
                      />
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-[var(--ccme-muted)]">
        Source : {source === "supabase" ? "Supabase (table dossiers)" : "Mock"}
      </p>
    </PortalPage>
  );
}
