import { PortalPage } from "@/components/templates/PortalPage";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { StockSection } from "@/components/billing/tables/StockSection";
import { loadArticles, loadStockMovements } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function StockPage() {
  const [{ connection, data: movements }, { data: articles }] = await Promise.all([
    loadStockMovements(),
    loadArticles(),
  ]);
  const productCount = articles.filter((a) => a.articleType === "product").length;
  const lowStock = articles.filter((a) => a.articleType === "product" && a.stockQuantity < 5).length;

  return (
    <PortalPage title="Stock" description="Mouvements, inventaire et alertes seuil." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Stock"
          description="Mouvements, inventaire, seuils d'alerte et valorisation des entrées/sorties."
        />
        <StockSection movements={movements} productCount={productCount} lowStock={lowStock} />
      </BillingShell>
    </PortalPage>
  );
}
