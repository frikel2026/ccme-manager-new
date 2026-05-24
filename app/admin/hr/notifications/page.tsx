import { HrSectionShell } from "@/components/hr/HrSectionShell";
import { loadNotifications } from "@/lib/hr/data";

export const dynamic = "force-dynamic";

export default async function HrNotificationsPage() {
  const { notifications } = await loadNotifications();

  return (
    <HrSectionShell
      title="Notifications internes"
      description="Alertes échéances, retards, documents manquants — architecture WhatsApp & email prête."
    >
      <ul className="space-y-3">
        {notifications.map((n) => (
          <li
            key={n.id}
            className={`rounded-xl border px-5 py-4 ${
              n.is_read ? "border-[var(--ccme-border)] bg-white" : "border-sky-200 bg-sky-50/50"
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-medium uppercase text-[var(--ccme-muted)]">
                  {n.notification_type}
                </span>
                <p className="mt-1 font-semibold text-[var(--ccme-primary)]">{n.title}</p>
                {n.body && <p className="mt-1 text-sm text-[var(--ccme-muted)]">{n.body}</p>}
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  n.severity === "high" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"
                }`}
              >
                {n.severity}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-[var(--ccme-muted)]">
        Canaux configurables via <code>hr_notifications.channels</code> : in_app, email, whatsapp.
      </p>
    </HrSectionShell>
  );
}
