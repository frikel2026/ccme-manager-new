import { PortalPage } from "@/components/templates/PortalPage";
import { InvoiceComposer } from "@/components/billing/InvoiceComposer";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { getBillingConnectionStatus } from "@/lib/billing/connection";
import { loadArticles } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{ edit?: string }>;
};

export default async function NouvelleFacturePage({ searchParams }: Props) {
  const { edit } = await searchParams;
  const connection = await getBillingConnectionStatus();
  const connected = connection.mode === "supabase" && connection.tablesReady;
  const { data: articles } = await loadArticles();

  return (
    <PortalPage title={edit ? "Modifier la facture" : "Nouvelle facture"} hideHeader>
      <BillingConnectionBanner connection={connection} />
      <InvoiceComposer connected={connected} articles={articles} editId={edit} />
    </PortalPage>
  );
}
