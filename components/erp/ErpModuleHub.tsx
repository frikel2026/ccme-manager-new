"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { PortalPage } from "@/components/templates/PortalPage";
import { ExecutiveCard } from "@/components/ui/ExecutiveCard";
import { ErpPageHeader } from "./ErpPageHeader";
import { cn } from "@/lib/utils";

export type HubLink = { href: string; label: string; description?: string };
export type HubFeature = {
  title: string;
  description: string;
  status: "live" | "beta" | "soon";
};

export type HubKpi = {
  label: string;
  value: string | number;
  sub?: string;
  trend?: { value: number; label: string };
  icon?: ReactNode;
};

type Props = {
  title: string;
  description: string;
  status?: "live" | "beta" | "soon";
  kpis?: HubKpi[];
  quickLinks?: HubLink[];
  features?: HubFeature[];
  relatedModules?: HubLink[];
  children?: ReactNode;
  actions?: ReactNode;
};

const statusBadge = {
  live: { label: "Actif", tone: "live" as const },
  beta: { label: "Bêta", tone: "beta" as const },
  soon: { label: "Bientôt", tone: "soon" as const },
};

const featureIcon = {
  live: CheckCircle2,
  beta: Sparkles,
  soon: Clock,
};

export function ErpModuleHub({
  title,
  description,
  status = "live",
  kpis = [],
  quickLinks = [],
  features = [],
  relatedModules = [],
  children,
  actions,
}: Props) {
  const badge = statusBadge[status];

  return (
    <PortalPage title={title} description={description} hideHeader>
      <ErpPageHeader title={title} description={description} badge={badge} actions={actions} />

      {kpis.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((k) => (
            <ExecutiveCard key={k.label} {...k} />
          ))}
        </div>
      )}

      {quickLinks.length > 0 && (
        <section className="mb-8">
          <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ccme-muted)]">
            Accès rapide
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center justify-between rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-[var(--ccme-accent)]/30 hover:shadow-[var(--shadow-executive)] hover:-translate-y-0.5"
              >
                <div>
                  <p className="text-[14px] font-semibold text-[var(--ccme-primary)]">{link.label}</p>
                  {link.description && (
                    <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">{link.description}</p>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-[var(--ccme-accent)] opacity-60 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
              </Link>
            ))}
          </div>
        </section>
      )}

      {children}

      {features.length > 0 && (
        <section className="mb-8">
          <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
            Fonctionnalités
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {features.map((f) => {
              const Icon = featureIcon[f.status];
              return (
                <div
                  key={f.title}
                  className="flex gap-3 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-4 shadow-sm"
                >
                  <Icon
                    className={cn(
                      "mt-0.5 h-5 w-5 shrink-0",
                      f.status === "live" && "text-emerald-600",
                      f.status === "beta" && "text-sky-600",
                      f.status === "soon" && "text-amber-600"
                    )}
                  />
                  <div>
                    <p className="font-semibold text-[var(--ccme-primary)]">{f.title}</p>
                    <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">{f.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {relatedModules.length > 0 && (
        <section className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface)]/50 p-5">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
            Modules liés
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {relatedModules.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="rounded-full border border-[var(--ccme-border)] bg-white px-3 py-1.5 text-[11px] font-medium text-[var(--ccme-primary)] transition hover:border-[var(--ccme-accent)]/40"
              >
                {m.label}
              </Link>
            ))}
          </div>
        </section>
      )}
    </PortalPage>
  );
}
