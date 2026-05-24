import { PortalPage } from "@/components/templates/PortalPage";
import { mockMessages } from "@/lib/mock/data";

export default function Page() {
  return (
    <PortalPage title="Messages" description="Communication avec votre équipe CCME.">
      <div className="space-y-3">
        {mockMessages.map((m) => (
          <div key={m.id} className={`rounded-xl border bg-white p-4 shadow-sm ${m.read ? "border-[var(--ccme-border)]" : "border-[var(--ccme-accent)]"}`}>
            <div className="flex items-center justify-between">
              <p className="font-medium text-[var(--ccme-primary)]">{m.subject}</p>
              <span className="text-xs text-[var(--ccme-muted)]">{m.date}</span>
            </div>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">De : {m.from}</p>
          </div>
        ))}
      </div>
    </PortalPage>
  );
}
