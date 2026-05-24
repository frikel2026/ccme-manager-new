import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { ArticlesTable } from "@/components/billing/tables/ArticlesTable";
import { loadArticles } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function ArticlesPage() {
  const { connection, data: articles } = await loadArticles();

  return (
    <PortalPage title="Articles & Services" description="Catalogue, prix et taux TVA." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Articles & services"
          description="Catalogue produits, prestations, prix unitaires et taux TVA Maroc."
        />
        <ArticlesTable articles={articles} connected={connection.mode === "supabase" && connection.tablesReady} />
      </BillingShell>
    </PortalPage>
  );
}
