import Link from "next/link";
import { notFound } from "next/navigation";
import { PortalPage } from "@/components/templates/PortalPage";
import { ComplianceShell } from "@/components/compliance/ComplianceShell";
import { ObligationStatusBadge } from "@/components/compliance/ObligationStatusBadge";
import { CATEGORY_LABELS, COMPLIANCE_BASE, SUBCATEGORY_LABELS } from "@/lib/compliance/constants";
import { loadObligationById } from "@/lib/compliance/data";
import { MOCK_COMPLIANCE_OBLIGATIONS } from "@/lib/compliance/mock-data";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ObligationDetailPage({ params }: Props) {
  const { id } = await params;
  const result = await loadObligationById(id);
  const obligation = result?.obligation ?? MOCK_COMPLIANCE_OBLIGATIONS.find((o) => o.id === id);

  if (!obligation) notFound();

  return (
    <PortalPage title={obligation.title} hideHeader>
      <ComplianceShell>
        <Link
          href={`${COMPLIANCE_BASE}/liste`}
          className="mb-4 inline-block text-[12px] font-medium text-[var(--ccme-accent)] hover:underline"
        >
          ← Retour à l&apos;échéancier
        </Link>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <section className="rounded-[var(--radius-lg)] bg-white p-6 shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ccme-muted-light)]">
                    {CATEGORY_LABELS[obligation.category]} · {SUBCATEGORY_LABELS[obligation.subcategory]}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--ccme-primary)]">
                    {obligation.title}
                  </h2>
                </div>
                <ObligationStatusBadge status={obligation.status} />
              </div>
              {obligation.description && (
                <p className="mt-4 text-[13px] text-[var(--ccme-muted)]">{obligation.description}</p>
              )}
              <dl className="mt-6 grid gap-3 sm:grid-cols-2 text-[12px]">
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Client</dt>
                  <dd className="font-medium text-[var(--ccme-primary)]">{obligation.clientName ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Échéance légale</dt>
                  <dd className="font-medium tabular-nums">{obligation.dueDate}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Période fiscale</dt>
                  <dd>{obligation.fiscalPeriod ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Plateforme dépôt</dt>
                  <dd>{obligation.filingPlatform ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Base légale</dt>
                  <dd>{obligation.legalBasis ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--ccme-muted-light)]">Responsable</dt>
                  <dd>{obligation.assigneeName ?? "—"}</dd>
                </div>
              </dl>
            </section>

            <section className="rounded-[var(--radius-lg)] bg-white p-6 shadow-[var(--shadow-card)]">
              <h3 className="text-[13px] font-semibold text-[var(--ccme-primary)]">Documents requis</h3>
              <ul className="mt-3 space-y-2">
                {obligation.requiredDocuments.map((d) => (
                  <li key={d} className="flex items-center gap-2 text-[12px]">
                    <span className="h-1 w-1 rounded-full bg-[var(--ccme-muted)]" />
                    {d}
                  </li>
                ))}
              </ul>
              {obligation.missingDocuments.length > 0 && (
                <>
                  <h4 className="mt-4 text-[11px] font-semibold uppercase text-red-600">Manquants</h4>
                  <ul className="mt-2 space-y-1">
                    {obligation.missingDocuments.map((d) => (
                      <li key={d} className="text-[12px] text-red-700">
                        {d}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <div className="rounded-[var(--radius-lg)] bg-white p-5 shadow-[var(--shadow-card)]">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted-light)]">
                Workflow
              </h3>
              <ul className="mt-3 space-y-2 text-[12px]">
                <li>
                  <span className="text-[var(--ccme-muted)]">Dépôt :</span> {obligation.filingStatus ?? "—"}
                </li>
                <li>
                  <span className="text-[var(--ccme-muted)]">Paiement :</span> {obligation.paymentStatus ?? "—"}
                </li>
                <li>
                  <span className="text-[var(--ccme-muted)]">Risque :</span>{" "}
                  <span className="font-semibold uppercase">{obligation.riskLevel}</span>
                </li>
                {obligation.penaltyEstimate != null && (
                  <li>
                    <span className="text-[var(--ccme-muted)]">Pénalité est. :</span>{" "}
                    {obligation.penaltyEstimate.toLocaleString("fr-MA")} MAD
                  </li>
                )}
              </ul>
            </div>
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50 p-5">
              <p className="text-[11px] text-[var(--ccme-muted)]">
                Historique, commentaires internes et reçus — disponibles après migration Supabase complète.
              </p>
            </div>
          </aside>
        </div>
      </ComplianceShell>
    </PortalPage>
  );
}
