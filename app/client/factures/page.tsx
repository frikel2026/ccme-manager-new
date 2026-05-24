import { PortalPage } from "@/components/templates/PortalPage";
import { StatusBadge, statusLabel, statusToVariant } from "@/components/ui/StatusBadge";
import { mockInvoices } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="Factures" description="Historique et statut de vos factures.">
      <div className="overflow-hidden rounded-xl border border-[var(--ccme-border)] bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b border-[var(--ccme-border)] bg-[var(--ccme-surface)]">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">N°</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Date</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Montant</th>
              <th className="px-4 py-3 text-left font-medium text-[var(--ccme-muted)]">Statut</th>
            </tr>
          </thead>
          <tbody>
            {mockInvoices.map((inv) => (
              <tr key={inv.id} className="border-b border-[var(--ccme-border)] last:border-0">
                <td className="px-4 py-3 font-medium text-[var(--ccme-primary)]">{inv.number}</td>
                <td className="px-4 py-3">{inv.date}</td>
                <td className="px-4 py-3">{inv.amount.toLocaleString("fr-MA")} MAD</td>
                <td className="px-4 py-3">
                  <StatusBadge label={statusLabel(inv.status)} variant={statusToVariant(inv.status)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalPage>
  );
}
