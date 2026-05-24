import type { ReactNode } from "react";
import Link from "next/link";
import { PortalPage } from "@/components/templates/PortalPage";
import { ErpPageHeader } from "./ErpPageHeader";
import { ExecutiveCard } from "@/components/ui/ExecutiveCard";

export type ClientHubLink = { href: string; label: string; description?: string };

type Props = {
  title: string;
  description: string;
  children?: ReactNode;
  kpis?: { label: string; value: string | number }[];
  links?: ClientHubLink[];
};

export function ClientPortalShell({ title, description, children, kpis, links }: Props) {
  return (
    <PortalPage title={title} hideHeader>
      <ErpPageHeader title={title} description={description} badge={{ label: "Espace client", tone: "live" }} />
      {kpis && kpis.length > 0 && (
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <ExecutiveCard key={k.label} label={k.label} value={k.value} />
          ))}
        </div>
      )}
      {children}
      {links && links.length > 0 && (
        <section className="mt-8">
          <h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
            Navigation
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="rounded-lg border border-[var(--ccme-border)] bg-white p-3 text-[13px] font-medium text-[var(--ccme-primary)] shadow-sm hover:border-[var(--ccme-accent)]/30"
              >
                {l.label}
                {l.description && (
                  <span className="mt-0.5 block text-[11px] font-normal text-[var(--ccme-muted)]">
                    {l.description}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}
    </PortalPage>
  );
}
