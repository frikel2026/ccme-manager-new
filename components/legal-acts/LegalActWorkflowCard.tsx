import Link from "next/link";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { WorkflowSteps } from "@/components/ui/WorkflowSteps";
import { getLegalActTypeById } from "@/lib/legal-acts/registry";
import type { LegalActInstance } from "@/lib/legal-acts/types";

type LegalActWorkflowCardProps = {
  instance: LegalActInstance;
};

export function LegalActWorkflowCard({ instance }: LegalActWorkflowCardProps) {
  const actType = getLegalActTypeById(instance.typeId);

  return (
    <article className="rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--ccme-muted)]">
            {instance.dossierRef}
          </p>
          <h3 className="mt-1 font-semibold text-[var(--ccme-primary)]">
            {actType?.labelFr ?? instance.typeId}
          </h3>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">{instance.clientName}</p>
        </div>
        <StatusBadge
          label={statusLabel(instance.status)}
          variant={statusToVariant(instance.status)}
        />
      </div>
      <div className="mt-4">
        <p className="mb-2 text-xs font-medium text-[var(--ccme-muted)]">
          Avancement du dossier
        </p>
        <WorkflowSteps currentStep={instance.currentStep} />
      </div>
      {actType && (
        <Link
          href={actType.publicHref}
          className="mt-4 inline-block text-sm font-medium text-[var(--ccme-accent)] hover:underline"
        >
          Voir le service associé →
        </Link>
      )}
    </article>
  );
}
