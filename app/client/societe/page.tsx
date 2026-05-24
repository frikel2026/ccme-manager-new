import { PortalPage } from "@/components/templates/PortalPage";
import { mockClientCompany } from "@/lib/mock/data";

export default function Page() {
  const c = mockClientCompany;
  const fields = [
    ["Raison sociale", c.name], ["Forme", c.forme], ["ICE", c.ice],
    ["RC", c.rc], ["Ville", c.ville], ["Gérant", c.gerant],
    ["Capital", c.capital], ["Activité", c.activite],
  ];
  return (
    <PortalPage title="Ma société" description="Informations légales et administratives de votre entreprise.">
      <dl className="grid gap-4 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <dt className="text-xs font-medium uppercase text-[var(--ccme-muted)]">{label}</dt>
            <dd className="mt-1 font-medium text-[var(--ccme-primary)]">{value}</dd>
          </div>
        ))}
      </dl>
    </PortalPage>
  );
}
