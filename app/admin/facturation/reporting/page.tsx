import { PortalPage } from "@/components/templates/PortalPage";
import { BillingReportingView } from "@/components/billing/BillingReportingView";
import { BillingConnectionBanner } from "@/components/billing/BillingConnectionBanner";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { loadBillingDashboard, loadExpenses, loadInvoices, loadPayments } from "@/lib/billing/data";

export const dynamic = "force-dynamic";

export default async function ReportingPage() {
  const [{ connection, data: dash }, { data: invoices }, { data: payments }, { data: expenses }] =
    await Promise.all([loadBillingDashboard(), loadInvoices(), loadPayments(), loadExpenses()]);

  const showEmptyHint =
    invoices.length === 0 && connection.mode === "supabase" && connection.tablesReady;

  return (
    <PortalPage title="Reporting Facturation" description="Rapports commerciaux et fiscaux." hideHeader>
      <BillingConnectionBanner connection={connection} />
      <BillingShell>
        <BillingSectionHeader
          title="Reporting"
          description="Synthèses ventes, TVA, trésorerie et balance clients — exports à venir."
        />
        <BillingReportingView
          stats={dash.stats}
          invoiceCount={invoices.length}
          paymentCount={payments.length}
          expenseCount={expenses.length}
          showEmptyHint={showEmptyHint}
        />
      </BillingShell>
    </PortalPage>
  );
}
