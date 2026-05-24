import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { ComplianceShell } from "@/components/compliance/ComplianceShell";
import { CATEGORY_LABELS, COMPLIANCE_BASE } from "@/lib/compliance/constants";
import { COMPLIANCE_CATEGORIES } from "@/lib/compliance/types";
import { getCatalogByCategory, MOROCCAN_OBLIGATION_CATALOG } from "@/lib/compliance/catalog";
import {
  Calculator,
  ClipboardList,
  FolderOpen,
  Globe,
  Landmark,
  Scale,
  Users,
} from "lucide-react";

const CATEGORY_ICONS: Record<string, typeof Calculator> = {
  fiscale: Calculator,
  sociale: Users,
  juridique: Scale,
  comptable: ClipboardList,
  administrative: FolderOpen,
  locale: Landmark,
  office_changes: Globe,
};

export default function ComplianceHubPage() {
  return (
    <PortalPage
      title="Centre de conformité marocain"
      description="Obligations fiscales, sociales, juridiques récurrentes, comptables, administratives et taxes locales — sans duplication des actes de modification statutaire."
      hideHeader
    >
      <ComplianceShell>
        <div className="mb-8 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-gradient-to-br from-[var(--ccme-primary)] to-[#152a45] p-8 text-white shadow-[var(--shadow-executive)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
            Moroccan Compliance Center
          </p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight">
            Pilotage conformité cabinet
          </h2>
          <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-white/70">
            {MOROCCAN_OBLIGATION_CATALOG.length} types d&apos;obligations référencées. Les modifications
            statutaires (siège, capital, dissolution…) restent dans{" "}
            <Link href="/admin/actes-juridiques" className="text-[var(--ccme-accent-light)] underline">
              Actes juridiques
            </Link>
            .
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`${COMPLIANCE_BASE}/dashboard`}
              className="rounded-[var(--radius-md)] bg-white px-4 py-2 text-[12px] font-semibold text-[var(--ccme-primary)] shadow-sm hover:bg-white/95"
            >
              Tableau de bord →
            </Link>
            <Link
              href={`${COMPLIANCE_BASE}/liste`}
              className="rounded-[var(--radius-md)] border border-white/20 px-4 py-2 text-[12px] font-semibold text-white hover:bg-white/10"
            >
              Échéancier complet
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COMPLIANCE_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] ?? ClipboardList;
            const count = getCatalogByCategory(cat).length;
            return (
              <Link
                key={cat}
                href={`${COMPLIANCE_BASE}/liste?category=${cat}`}
                className="group rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-5 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-executive)]"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--ccme-accent-muted)] text-[var(--ccme-accent)] transition-colors group-hover:bg-[var(--ccme-primary)] group-hover:text-white">
                    <Icon className="h-5 w-5" strokeWidth={1.5} />
                  </span>
                  <div>
                    <p className="font-semibold text-[var(--ccme-primary)]">{CATEGORY_LABELS[cat]}</p>
                    <p className="mt-1 text-[11px] text-[var(--ccme-muted)]">{count} obligations référencées</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </ComplianceShell>
    </PortalPage>
  );
}
