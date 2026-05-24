import { PortalPage } from "@/components/templates/PortalPage";
import { mockDeadlines } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="Échéances" description="Calendrier de vos obligations à venir.">
      <div className="space-y-3">
        {mockDeadlines.map((d) => (
          <div key={d.id} className="flex items-center justify-between rounded-xl border border-[var(--ccme-border)] bg-white p-4 shadow-sm">
            <div>
              <p className="font-medium text-[var(--ccme-primary)]">{d.label}</p>
              <p className="text-sm text-[var(--ccme-muted)]">{d.type}</p>
            </div>
            <span className="text-sm font-medium text-[var(--ccme-accent)]">{d.date}</span>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
