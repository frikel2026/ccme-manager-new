import { Suspense } from "react";
import { PortalPage } from "@/components/templates/PortalPage";
import { ComplianceShell } from "@/components/compliance/ComplianceShell";
import { ObligationList } from "@/components/compliance/ObligationList";
import { loadComplianceObligations } from "@/lib/compliance/data";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ category?: string; subcategory?: string; status?: string }> };

async function ListeContent({ searchParams }: Props) {
  const params = await searchParams;
  const { obligations, source } = await loadComplianceObligations({
    category: params.category,
    subcategory: params.subcategory,
    status: params.status,
  });

  return (
    <>
      {source === "mock" && (
        <div className="mb-4 rounded-[var(--radius-md)] border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[12px] text-amber-900">
          Données de démonstration — connectez Supabase et appliquez la migration conformité.
        </div>
      )}
      <ObligationList
        obligations={obligations}
        initialCategory={params.category ?? null}
        initialSubcategory={params.subcategory ?? null}
      />
    </>
  );
}

export default function ComplianceListPage({ searchParams }: Props) {
  return (
    <PortalPage
      title="Échéancier conformité"
      description="Filtres avancés par catégorie, statut, client et risque."
      hideHeader
    >
      <Suspense fallback={<p className="text-sm text-[var(--ccme-muted)]">Chargement...</p>}>
        <ComplianceShell>
          <ListeContent searchParams={searchParams} />
        </ComplianceShell>
      </Suspense>
    </PortalPage>
  );
}
