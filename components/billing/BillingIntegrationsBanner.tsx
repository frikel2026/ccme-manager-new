import Link from "next/link";
import { BILLING_INTEGRATIONS } from "@/lib/billing/integrations";

export function BillingIntegrationsBanner() {
  const links = [
    BILLING_INTEGRATIONS.clients,
    BILLING_INTEGRATIONS.ged,
    BILLING_INTEGRATIONS.accounting,
    BILLING_INTEGRATIONS.tvaObligations,
    BILLING_INTEGRATIONS.timesheet,
  ];

  return (
    <div className="rounded-[var(--billing-radius)] border border-[var(--billing-border)] bg-[var(--billing-card)] px-4 py-3 shadow-sm">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ccme-muted-light)]">
        Intégrations CCME
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded border border-[var(--ccme-border)] bg-white px-2 py-1 text-[10px] font-medium text-[var(--ccme-primary)] hover:border-[var(--ccme-accent)]"
          >
            {l.label}
          </Link>
        ))}
        <span className="rounded border border-dashed border-[var(--ccme-border)] px-2 py-1 text-[10px] text-[var(--ccme-muted)]">
          {BILLING_INTEGRATIONS.email.label}
        </span>
        <span className="rounded border border-dashed border-[var(--ccme-border)] px-2 py-1 text-[10px] text-[var(--ccme-muted)]">
          {BILLING_INTEGRATIONS.whatsapp.label}
        </span>
      </div>
    </div>
  );
}
