import { PortalPage } from "@/components/templates/PortalPage";
import { mockFiscalCalendar } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="Calendrier fiscal" description="Échéances fiscales de tous les clients.">
      <div className="space-y-3">
        {mockFiscalCalendar.map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{e.label}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{e.type}</p>
            </div>
            <span className="text-sm font-medium text-[var(--ccme-accent)]">{e.date}</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
