import Link from "next/link";
import {
  APP_BRAND_LINE,
  APP_DESCRIPTION,
  APP_NAME,
  APP_TAGLINE,
} from "@/lib/constants";
import type { ExecutiveDashboardData } from "@/lib/dashboard/types";
import {
  WORKSPACE_MODULES,
  WORKSPACE_PILLARS,
  WORKSPACE_QUICK_ACTIONS,
} from "@/lib/home/workspace-modules";
import { WorkspaceModuleCard } from "@/components/home/WorkspaceModuleCard";
import { ArrowRight, Building2, LayoutGrid, Sparkles } from "lucide-react";

function formatMad(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} M MAD`;
  if (value >= 1_000) return `${Math.round(value / 1_000)} k MAD`;
  return `${value.toLocaleString("fr-MA")} MAD`;
}

function KpiCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: string | number;
  sub?: string;
  highlight?: "warning" | "success" | "default";
}) {
  const valueClass =
    highlight === "warning"
      ? "text-[var(--ccme-warning)]"
      : highlight === "success"
        ? "text-[var(--ccme-success)]"
        : "text-[var(--ccme-primary)]";

  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white p-5 shadow-[var(--shadow-card)]">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
        {label}
      </p>
      <p className={`mt-2 text-2xl font-bold tabular-nums tracking-tight ${valueClass}`}>
        {value}
      </p>
      {sub && <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">{sub}</p>}
    </div>
  );
}

function ActivityList({
  activities,
  emptyLabel,
}: {
  activities: ExecutiveDashboardData["activities"];
  emptyLabel: string;
}) {
  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--ccme-border)] bg-white/60 px-6 py-14 text-center">
        <Sparkles className="h-8 w-8 text-[var(--ccme-muted-light)]" strokeWidth={1.25} />
        <p className="mt-3 max-w-xs text-sm text-[var(--ccme-muted)]">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-[var(--ccme-border)] rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-white shadow-[var(--shadow-card)]">
      {activities.map((item) => (
        <li key={item.id}>
          {item.href ? (
            <Link
              href={item.href}
              className="flex flex-col gap-0.5 px-5 py-4 transition-colors hover:bg-[var(--ccme-surface)] sm:flex-row sm:items-center sm:justify-between"
            >
              <ActivityRow item={item} />
            </Link>
          ) : (
            <div className="flex flex-col gap-0.5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <ActivityRow item={item} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function ActivityRow({ item }: { item: ExecutiveDashboardData["activities"][0] }) {
  const date = new Date(item.createdAt);
  const when = Number.isNaN(date.getTime())
    ? item.createdAt
    : date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });

  return (
    <>
      <div>
        <p className="text-sm font-medium text-[var(--ccme-primary)]">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-xs text-[var(--ccme-muted)]">{item.description}</p>
        )}
      </div>
      <div className="mt-1 flex shrink-0 items-center gap-2 sm:mt-0">
        {item.module && (
          <span className="rounded-full bg-[var(--ccme-accent-muted)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ccme-accent)]">
            {item.module}
          </span>
        )}
        <span className="text-xs tabular-nums text-[var(--ccme-muted)]">{when}</span>
      </div>
    </>
  );
}

type Props = {
  snapshot: ExecutiveDashboardData;
};

export function WorkspaceHome({ snapshot }: Props) {
  const { kpis, activities, alertCount, source } = snapshot;
  const dataLive = source === "supabase";

  return (
    <div className="min-w-0 bg-[var(--ccme-surface)]">
      {/* Hero — application workspace, not marketing */}
      <section className="relative overflow-hidden border-b border-[var(--ccme-border)] bg-[var(--ccme-midnight)] text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 20% 0%, rgba(184,149,108,0.18) 0%, transparent 55%), radial-gradient(ellipse 60% 50% at 90% 80%, rgba(61,139,139,0.12) 0%, transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-[var(--content-max-width)] px-6 py-12 sm:py-16 lg:px-10">
          <div className="flex flex-col gap-10 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ccme-accent-light)]">
                {APP_BRAND_LINE}
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-[2.75rem]">
                {APP_NAME}
              </h1>
              <p className="mt-4 text-lg font-medium text-white/90">{APP_TAGLINE}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/65">
                {APP_DESCRIPTION}
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
              <Link
                href="/admin/dashboard"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--ccme-accent)] px-6 text-sm font-semibold text-[var(--ccme-midnight)] transition-colors hover:bg-[var(--ccme-accent-light)]"
              >
                <LayoutGrid className="h-4 w-4" />
                Back-office cabinet
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/client/dashboard"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/10"
              >
                <Building2 className="h-4 w-4" />
                Espace client
              </Link>
            </div>
          </div>

          {!dataLive && (
            <p className="mt-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
              Aperçu démonstration — connectez Supabase pour afficher les indicateurs en temps réel.
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[var(--content-max-width)] space-y-14 px-6 py-12 lg:px-10">
        {/* KPI strip */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[var(--ccme-primary)]">Vue opérationnelle</h2>
              <p className="mt-1 text-sm text-[var(--ccme-muted)]">
                Synthèse cabinet — clients, obligations, dossiers et facturation
              </p>
            </div>
            <Link
              href="/admin/dashboard"
              className="hidden text-sm font-semibold text-[var(--ccme-accent)] hover:underline sm:inline"
            >
              Cockpit complet →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Clients actifs"
              value={dataLive ? kpis.activeClients : "—"}
              sub={
                kpis.activeClientsTrend
                  ? `${kpis.activeClientsTrend.value > 0 ? "+" : ""}${kpis.activeClientsTrend.value}% ${kpis.activeClientsTrend.label}`
                  : "Portefeuille suivi"
              }
            />
            <KpiCard
              label="Obligations en cours"
              value={dataLive ? kpis.pendingObligations : "—"}
              sub={
                kpis.pendingOverdue
                  ? `${kpis.pendingOverdue} en retard`
                  : "Fiscal, social & juridique"
              }
              highlight={kpis.pendingOverdue ? "warning" : "default"}
            />
            <KpiCard
              label="Dossiers ouverts"
              value={dataLive ? kpis.openDossiers : "—"}
              sub="Juridique, comptable & opérationnel"
            />
            <KpiCard
              label="Honoraires du mois"
              value={dataLive ? formatMad(kpis.monthlyRevenue) : "—"}
              sub={kpis.monthlyRevenueSub ?? "Facturation émise"}
              highlight="success"
            />
          </div>
          {alertCount > 0 && (
            <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--ccme-warning)]/30 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span className="font-semibold">{alertCount} alerte{alertCount > 1 ? "s" : ""}</span>
              <span className="text-amber-800/80">nécessitent votre attention</span>
              <Link href="/admin/notifications" className="ml-auto font-semibold text-[var(--ccme-accent)] hover:underline">
                Voir →
              </Link>
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section>
          <h2 className="text-lg font-bold text-[var(--ccme-primary)]">Actions rapides</h2>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">
            Raccourcis vers les opérations les plus fréquentes du cabinet
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {WORKSPACE_QUICK_ACTIONS.map((action) => (
              <Link
                key={action.href + action.label}
                href={action.href}
                className="group inline-flex flex-col rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-4 py-3 shadow-[var(--shadow-card)] transition-all hover:border-[var(--ccme-accent)]/30 hover:shadow-[var(--shadow-card-hover)]"
              >
                <span className="text-sm font-semibold text-[var(--ccme-primary)] group-hover:text-[var(--ccme-accent)]">
                  {action.label}
                </span>
                {action.description && (
                  <span className="mt-0.5 text-[11px] text-[var(--ccme-muted)]">{action.description}</span>
                )}
              </Link>
            ))}
          </div>
        </section>

        {/* Modules grid */}
        <section>
          <h2 className="text-lg font-bold text-[var(--ccme-primary)]">Modules & accès rapides</h2>
          <p className="mt-1 text-sm text-[var(--ccme-muted)]">
            Plateforme unifiée — juridique, fiscal, social, facturation, RH et documentaire
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {WORKSPACE_MODULES.map((mod) => (
              <WorkspaceModuleCard key={mod.id} module={mod} />
            ))}
          </div>
        </section>

        <div className="grid gap-10 lg:grid-cols-5">
          {/* Pillars */}
          <section className="lg:col-span-2">
            <h2 className="text-lg font-bold text-[var(--ccme-primary)]">Périmètre plateforme</h2>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">
              CCME Manager couvre l&apos;ensemble du cycle de vie client du cabinet.
            </p>
            <ul className="mt-5 space-y-3">
              {WORKSPACE_PILLARS.map((pillar) => (
                <li
                  key={pillar}
                  className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-4 py-3 text-sm text-[var(--ccme-primary)] shadow-[var(--shadow-card)]"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--ccme-accent)]" />
                  {pillar}
                </li>
              ))}
            </ul>
            <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-gradient-to-br from-[var(--ccme-primary)] to-[var(--ccme-primary-light)] p-5 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ccme-accent-light)]">
                Deux espaces de travail
              </p>
              <p className="mt-2 text-sm text-white/75">
                Le back-office pilote les opérations internes. L&apos;espace client offre un portail
                dédié et sécurisé.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href="/admin/dashboard"
                  className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
                >
                  Back-office
                </Link>
                <Link
                  href="/client/dashboard"
                  className="rounded-md bg-[var(--ccme-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--ccme-midnight)]"
                >
                  Espace client
                </Link>
              </div>
            </div>
          </section>

          {/* Activity */}
          <section className="lg:col-span-3">
            <h2 className="text-lg font-bold text-[var(--ccme-primary)]">Activité récente</h2>
            <p className="mt-1 text-sm text-[var(--ccme-muted)]">
              Dernières mises à jour clients, factures et obligations
            </p>
            <div className="mt-5">
              <ActivityList
                activities={activities}
                emptyLabel="Aucune activité récente pour le moment. Les opérations du cabinet apparaîtront ici dès qu'elles seront enregistrées."
              />
            </div>
          </section>
        </div>

        {/* Footer CTA — discrete, not marketing-heavy */}
        <section className="rounded-[var(--radius-xl)] border border-[var(--ccme-border)] bg-white px-6 py-8 text-center shadow-[var(--shadow-card)] sm:px-10">
          <p className="text-sm font-semibold uppercase tracking-wider text-[var(--ccme-muted)]">
            Besoin d&apos;accompagnement ?
          </p>
          <p className="mt-2 text-[var(--ccme-muted)]">
            Contactez le cabinet pour un échange sur votre organisation et vos besoins.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex h-10 items-center rounded-[var(--radius-md)] border border-[var(--ccme-border)] px-5 text-sm font-semibold text-[var(--ccme-primary)] hover:bg-[var(--ccme-surface)]"
            >
              Nous contacter
            </Link>
            <Link
              href="/services"
              className="inline-flex h-10 items-center rounded-[var(--ccme-primary)] px-5 text-sm font-semibold text-white hover:bg-[var(--ccme-primary-light)]"
            >
              Catalogue services
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
