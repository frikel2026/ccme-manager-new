import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  getLegalFormLabel,
  getOperationLabel,
} from "@/lib/legal-erp/taxonomy";

export const dynamic = "force-dynamic";

type Params = { id: string };

type DossierFull = {
  id: string;
  reference: string | null;
  title: string;
  status: string;
  operation_code: string | null;
  operation_subtype_code: string | null;
  legal_form_code: string | null;
  client_id: string | null;
  created_at: string;
  metadata: Record<string, unknown> | null;
};

type StepRow = {
  step_code: string;
  step_order: number;
  status: string;
};

type RequiredDocRow = {
  document_type: string;
  label: string;
  is_required: boolean;
  is_provided: boolean;
};

async function loadDossier(id: string): Promise<{
  dossier: DossierFull | null;
  steps: StepRow[];
  required: RequiredDocRow[];
  clientName: string | null;
}> {
  if (!isSupabaseAdminConfigured()) {
    return { dossier: null, steps: [], required: [], clientName: null };
  }
  const admin = createAdminClient();
  const { data: dossier } = await admin
    .from("dossiers")
    .select(
      "id, reference, title, status, operation_code, operation_subtype_code, legal_form_code, client_id, created_at, metadata"
    )
    .eq("id", id)
    .maybeSingle();

  if (!dossier) {
    return { dossier: null, steps: [], required: [], clientName: null };
  }

  const [{ data: steps }, { data: required }, { data: client }] =
    await Promise.all([
      admin
        .from("legal_dossier_steps")
        .select("step_code, step_order, status")
        .eq("dossier_id", id)
        .order("step_order", { ascending: true }),
      admin
        .from("legal_required_documents")
        .select("document_type, label, is_required, is_provided")
        .eq("dossier_id", id),
      dossier.client_id
        ? admin
            .from("clients")
            .select("name")
            .eq("id", dossier.client_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  return {
    dossier: dossier as DossierFull,
    steps: (steps ?? []) as StepRow[],
    required: (required ?? []) as RequiredDocRow[],
    clientName: (client as { name?: string } | null)?.name ?? null,
  };
}

const STEP_LABELS: Record<string, string> = {
  demande: "Demande",
  documents: "Documents",
  redaction: "Rédaction",
  validation: "Validation",
  depot: "Dépôt",
  cloture: "Clôture",
};

export default async function DossierDetailPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { id } = await params;
  const { dossier, steps, required, clientName } = await loadDossier(id);

  if (!dossier) notFound();

  return (
    <PortalPage
      title={dossier.title}
      description={`Référence ${dossier.reference ?? dossier.id.slice(0, 8)}`}
    >
      <div className="mb-4">
        <Link
          href="/admin/dossiers"
          className="text-sm font-medium text-[var(--ccme-accent)] hover:underline"
        >
          ← Retour aux dossiers
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm lg:col-span-2">
          <p className="text-sm font-semibold text-[var(--ccme-primary)]">Informations</p>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[var(--ccme-muted)]">Statut</dt>
              <dd>
                <StatusBadge
                  label={statusLabel(dossier.status)}
                  variant={statusToVariant(dossier.status)}
                />
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ccme-muted)]">Client</dt>
              <dd className="text-[var(--ccme-primary)]">{clientName ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-[var(--ccme-muted)]">Forme juridique</dt>
              <dd className="text-[var(--ccme-primary)]">
                {dossier.legal_form_code
                  ? getLegalFormLabel(dossier.legal_form_code)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ccme-muted)]">Opération</dt>
              <dd className="text-[var(--ccme-primary)]">
                {dossier.operation_code
                  ? getOperationLabel(dossier.operation_code)
                  : "—"}
                {dossier.operation_subtype_code && (
                  <span className="ml-1 text-[var(--ccme-muted)]">
                    · {dossier.operation_subtype_code}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ccme-muted)]">Créé le</dt>
              <dd className="text-[var(--ccme-primary)]">
                {new Date(dossier.created_at).toLocaleString("fr-FR")}
              </dd>
            </div>
            <div>
              <dt className="text-[var(--ccme-muted)]">Référence</dt>
              <dd className="font-mono text-xs text-[var(--ccme-primary)]">
                {dossier.reference ?? "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-[var(--ccme-primary)]">
            Workflow
          </p>
          {steps.length === 0 ? (
            <p className="mt-2 text-xs text-[var(--ccme-muted)]">
              Workflow non initialisé. Exécutez{" "}
              <code>init_dossier_workflow()</code> dans Supabase.
            </p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm">
              {steps.map((step) => (
                <li
                  key={step.step_code}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ccme-border)] px-3 py-2"
                >
                  <span className="text-[var(--ccme-primary)]">
                    {step.step_order}. {STEP_LABELS[step.step_code] ?? step.step_code}
                  </span>
                  <StatusBadge
                    label={statusLabel(step.status)}
                    variant={statusToVariant(step.status)}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
        <p className="text-sm font-semibold text-[var(--ccme-primary)]">
          Documents requis
        </p>
        {required.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--ccme-muted)]">
            Aucune liste de documents pré-configurée pour ce dossier.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {required.map((doc) => (
              <li
                key={doc.document_type}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ccme-border)] px-3 py-2"
              >
                <span className="text-[var(--ccme-primary)]">
                  {doc.label}
                  {!doc.is_required && (
                    <span className="ml-2 text-xs text-[var(--ccme-muted)]">
                      (optionnel)
                    </span>
                  )}
                </span>
                <StatusBadge
                  label={doc.is_provided ? "Fourni" : "Manquant"}
                  variant={doc.is_provided ? "success" : "warning"}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </PortalPage>
  );
}
