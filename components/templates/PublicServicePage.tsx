import Link from "next/link";
import type { ReactNode } from "react";
import { PublicPageContainer } from "@/components/layout/PublicPageContainer";
import { PageTitle } from "@/components/ui/PageTitle";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { WorkflowSteps } from "@/components/ui/WorkflowSteps";
import type { ServicePageContent } from "@/lib/content/public-pages";

type PublicServicePageProps = ServicePageContent & {
  children?: ReactNode;
  relatedServices?: { title: string; description: string; href: string }[];
};

export function PublicServicePage({
  title,
  description,
  features,
  backHref,
  backLabel,
  showWorkflow,
  children,
  relatedServices,
}: PublicServicePageProps) {
  return (
    <PublicPageContainer>
      {backHref && backLabel && (
        <Link
          href={backHref}
          className="mb-6 inline-block text-sm text-[var(--ccme-accent)] hover:underline"
        >
          ← {backLabel}
        </Link>
      )}
      <PageTitle title={title} description={description} />
      <ul className="mb-8 space-y-2">
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2 text-sm text-[var(--ccme-muted)]"
          >
            <span className="mt-1 text-[var(--ccme-accent)]">✓</span>
            {feature}
          </li>
        ))}
      </ul>
      {showWorkflow && (
        <div className="mb-8 rounded-xl border border-[var(--ccme-border)] bg-white p-5 shadow-sm">
          <p className="mb-3 text-sm font-semibold text-[var(--ccme-primary)]">
            Parcours type CCME
          </p>
          <WorkflowSteps currentStep="demande" />
          <p className="mt-3 text-xs text-[var(--ccme-muted)]">
            Demande → Documents → Rédaction → Validation → Dépôt → Clôture
          </p>
        </div>
      )}
      {children}
      {relatedServices && relatedServices.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-4 text-lg font-semibold text-[var(--ccme-primary)]">
            Services associés
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedServices.map((service) => (
              <ServiceCard key={service.href} {...service} />
            ))}
          </div>
        </div>
      )}
    </PublicPageContainer>
  );
}
