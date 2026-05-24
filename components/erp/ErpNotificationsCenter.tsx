"use client";

import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { ERP_NOTIFICATIONS, type ErpNotification } from "@/lib/erp/notifications";
import { ErpPageHeader } from "./ErpPageHeader";
import { cn } from "@/lib/utils";

const typeLabels: Record<ErpNotification["type"], string> = {
  obligation: "Obligation",
  payment: "Paiement",
  legal: "Juridique",
  document: "Document",
  hr: "RH",
  system: "Système",
};

export function ErpNotificationsCenter() {
  const unread = ERP_NOTIFICATIONS.filter((n) => !n.read);

  return (
    <div>
      <ErpPageHeader
        title="Centre de notifications"
        description="Alertes consolidées — obligations, paiements, juridique, documents et RH."
        badge={{ label: `${unread.length} non lues`, tone: unread.length ? "beta" : "live" }}
        actions={
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-3 text-[12px] font-semibold text-[var(--ccme-primary)] hover:shadow-sm"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Tout marquer lu
          </button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          { label: "Non lues", value: unread.length },
          { label: "Priorité haute", value: unread.filter((n) => n.severity === "high").length },
          { label: "Total", value: ERP_NOTIFICATIONS.length },
        ].map((s) => (
          <div
            key={s.label}
            className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-4 shadow-[var(--shadow-card)]"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[var(--ccme-primary)]">{s.value}</p>
          </div>
        ))}
      </div>

      <ul className="space-y-2">
        {ERP_NOTIFICATIONS.map((n) => (
          <li key={n.id}>
            <Link
              href={n.href}
              className={cn(
                "flex items-start gap-4 rounded-[var(--radius-lg)] border px-5 py-4 transition hover:shadow-md",
                n.read
                  ? "border-[var(--ccme-border)] bg-white"
                  : "border-sky-200/80 bg-gradient-to-r from-sky-50/80 to-white shadow-sm"
              )}
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  n.severity === "high" ? "bg-red-50 text-red-600" : "bg-[var(--ccme-accent-muted)] text-[var(--ccme-accent)]"
                )}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-semibold uppercase text-[var(--ccme-muted)]">
                    {typeLabels[n.type]}
                  </span>
                  {!n.read && (
                    <span className="rounded-full bg-[var(--ccme-accent)] px-1.5 py-0.5 text-[9px] font-bold text-white">
                      Nouveau
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-semibold text-[var(--ccme-primary)]">{n.title}</p>
                <p className="mt-1 text-[13px] text-[var(--ccme-muted)]">{n.body}</p>
                <p className="mt-2 text-[11px] text-[var(--ccme-muted-light)]">
                  {new Date(n.createdAt).toLocaleString("fr-MA")}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
