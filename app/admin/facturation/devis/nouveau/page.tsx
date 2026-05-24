import { PortalPage } from "@/components/templates/PortalPage";
import { QuoteComposer } from "@/components/billing/QuoteComposer";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { getBillingConnectionStatus } from "@/lib/billing/connection";
import { loadArticles } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function NouveauDevisPage() {
  const connection = await getBillingConnectionStatus();
  const connected = connection.mode === "supabase" && connection.tablesReady;
  const { data: articles } = await loadArticles();

  return (
    <PortalPage title="Nouveau devis" hideHeader>
      <BillingConnectionBanner connection={connection} />
      <QuoteComposer connected={connected} articles={articles} />
    </PortalPage>
  );
}
