import { PortalPage } from "@/components/templates/PortalPage";
import { BillingShell } from "@/components/billing/BillingShell";
import { BillingSectionHeader } from "@/components/billing/ui/BillingSectionHeader";
import { CompanySettingsForm } from "@/components/billing/CompanySettingsForm";
import { loadCompanySettings } from "@/lib/billing/company";

export const dynamic = "force-dynamic";

export default async function ParametresPage() {
  const settings = await loadCompanySettings();

  return (
    <PortalPage title="Paramètres facturation" hideHeader>
      <BillingShell>
        <BillingSectionHeader
          title="Paramètres de l'entreprise"
          description="Logo, cachet, signature, informations légales — appliqués automatiquement à tous les documents."
        />
        <CompanySettingsForm initialSettings={settings} />
      </BillingShell>
    </PortalPage>
  );
}
