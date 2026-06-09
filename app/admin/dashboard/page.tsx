import Link from "next/link";
import {
  Briefcase,
  ClipboardList,
  Receipt,
  Users,
  Wallet,
  Scale,
  Calculator,
  Bell,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { PortalPage } from "@/components/templates/PortalPage";
import { ErpPageHeader } from "@/components/erp";
import { ExecutiveCard } from "@/components/ui/ExecutiveCard";
import { loadExecutiveDashboard } from "@/lib/dashboard/executive-dashboard";

export const dynamic = "force-dynamic";

function formatActivityTime(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffH = Math.floor(diffMs / 3600000);
    if (diffH < 1) return "À l'instant";
    if (diffH < 24) return `Il y a ${diffH}h`;
    return d.toLocaleDateString("fr-MA", { day: "numeric", month: "short" });
  } catch {
    return "";
  }
}

export default async function Page() {
  const { kpis, alertCount, activities, source, error, moduleMeta } =
    await loadExecutiveDashboard();

  const kpiCards = [
    {
      label: "Clients actifs",
      value: kpis.activeClients,
      icon: <Users className="h-5 w-5" strokeWidth={1.5} />,
      trend: kpis.activeClientsTrend,
    },
    {
      label: "Missions actives",
      value: kpis.openDossiers,
      icon: <Briefcase className="h-5 w-5" strokeWidth={1.5} />,
      trend: kpis.openDossiersTrend,
    },
    {
      label: "Obligations en attente",
      value: kpis.pendingObligations,
      icon: <ClipboardList className="h-5 w-5" strokeWidth={1.5} />,
      sub:
        kpis.pendingOverdue && kpis.pendingOverdue > 0
          ? `${kpis.pendingOverdue} en retard`
          : undefined,
    },
    {
      label: "CA mensuel",
      value: `${kpis.monthlyRevenue.toLocaleString("fr-MA")} MAD`,
      icon: <Receipt className="h-5 w-5" strokeWidth={1.5} />,
      sub: kpis.monthlyRevenueSub,
    },
  ];

  const modules = [
    { href: "/admin/facturation", label: "Facturation", icon: Receipt, desc: "Devis, factures, trésorerie" },
    { href: "/admin/obligations-formalites", label: "Conformité Maroc", icon: ClipboardList, desc: "Obligations & formalités" },
    { href: "/admin/comptabilite", label: "Comptabilité", icon: Calculator, desc: "Demandes & reporting" },
    { href: "/admin/actes-juridiques", label: "Juridique", icon: Scale, desc: "Actes & formalités" },
    { href: "/admin/ged", label: "GED", icon: Briefcase, desc: "Documents & OCR" },
    { href: "/admin/hr", label: "RH", icon: Users, desc: "Timesheet & productivité" },
    { href: "/admin/tresorerie", label: "Trésorerie", icon: Wallet, desc: "Cash & encaissements" },
    {
      href: "/admin/clients/notifications",
      label: "Notifications",
      icon: Bell,
      desc: `${moduleMeta.notificationsUnread || alertCount} alertes`,
    },
  ];

  const quickLinks = [
    { href: "/admin/clients/crm", label: "CRM clients" },
    { href: "/admin/facturation/factures/nouveau", label: "Nouvelle facture" },
    { href: "/admin/assistant", label: "CCME Copilot" },
    { href: "/admin/permissions", label: "Permissions" },
  ];

  return (
    <PortalPage title="Tableau de bord" hideHeader>
      <ErpPageHeader
        title="Tableau de bord exécutif"
        description="Vue consolidée du cabinet — clients, missions, obligations, finance et équipe."
        badge={{ label: source === "supabase" ? "Live" : "Hors ligne", tone: source === "supabase" ? "live" : "soon" }}
        actions={
          <Link
            href="/admin/clients/notifications"
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--ccme-border)] bg-white px-3 text-[12px] font-semibold shadow-sm"
          >
            <Bell className="h-3.5 w-3.5" />
            {alertCount} alerte{alertCount !== 1 ? "s" : ""}
          </Link>
        }
      />

      {source === "unconfigured" && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Supabase non configuré — les indicateurs affichent zéro. Configurez les variables d&apos;environnement pour
          connecter les données réelles.
        </div>
      )}

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Impossible de charger certaines données : {error}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((k) => (
          <ExecutiveCard key={k.label} {...k} />
        ))}
      </div>

      {moduleMeta.ago && (
        <section className="mt-8">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ccme-muted)]">
              Conformité juridique AGO
            </h3>
            <Link
              href="/admin/actes-juridiques/ago-conformite"
              className="text-[11px] font-medium text-[var(--ccme-primary)] hover:underline"
            >
              Voir le module →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { label: "AGO à préparer", value: moduleMeta.ago.ago_a_preparer },
              { label: "AGO en retard", value: moduleMeta.ago.ago_en_retard },
              { label: "Dépôts à effectuer", value: moduleMeta.ago.depots_a_effectuer },
              { label: "Dépôts en retard", value: moduleMeta.ago.depots_en_retard },
              { label: "Risques élevés", value: moduleMeta.ago.risques_eleves },
            ].map((w) => (
              <div
                key={w.label}
                className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-4 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[var(--ccme-accent)]" strokeWidth={1.5} />
                  <p className="text-[11px] font-medium text-[var(--ccme-muted)]">{w.label}</p>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--ccme-primary)]">{w.value}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ccme-muted)]">
          Modules ERP
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className="group rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:border-[var(--ccme-accent)]/30 hover:shadow-[var(--shadow-executive)] hover:-translate-y-0.5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--ccme-accent-muted)] ring-1 ring-[var(--ccme-accent)]/10">
                  <Icon className="h-4.5 w-4.5 text-[var(--ccme-accent)]" strokeWidth={1.5} />
                </div>
                <p className="mt-3.5 text-[14px] font-semibold text-[var(--ccme-primary)]">{m.label}</p>
                <p className="mt-1 text-[12px] text-[var(--ccme-muted)]">{m.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Activité récente</h3>
            <Link
              href="/admin/settings/logs"
              className="text-[10px] font-medium uppercase tracking-wider text-[var(--ccme-muted-light)] hover:text-[var(--ccme-accent)]"
            >
              Journal complet
            </Link>
          </div>
          {activities.length === 0 ? (
            <p className="mt-5 text-[13px] text-[var(--ccme-muted)]">Aucune activité récente enregistrée.</p>
          ) : (
            <ul className="mt-5 space-y-0">
              {activities.map((item) => {
                const content = (
                  <>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--ccme-accent)]/70" />
                    <span className="min-w-0 flex-1 text-[var(--ccme-primary)]">{item.title}</span>
                    <span className="shrink-0 text-[11px] text-[var(--ccme-muted-light)]">
                      {formatActivityTime(item.createdAt)}
                    </span>
                  </>
                );
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 border-b border-[var(--ccme-border)] py-3.5 text-[13px] last:border-0"
                  >
                    {item.href ? (
                      <Link href={item.href} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">
                        {content}
                      </Link>
                    ) : (
                      <div className="flex min-w-0 flex-1 items-center gap-3">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-[var(--radius-lg)] border border-[var(--ccme-border)] bg-[var(--ccme-surface-elevated)] p-6 shadow-[var(--shadow-card)]">
          <h3 className="text-[14px] font-semibold text-[var(--ccme-primary)]">Accès rapide</h3>
          <ul className="mt-4 space-y-0.5">
            {quickLinks.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="group flex items-center justify-between rounded-[var(--radius-md)] px-3 py-3 text-[13px] font-medium text-[var(--ccme-muted)] transition-colors hover:bg-[var(--ccme-surface)] hover:text-[var(--ccme-primary)]"
                >
                  {l.label}
                  <span className="text-[var(--ccme-accent)] opacity-60 transition-opacity group-hover:opacity-100">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {alertCount > 0 && (
            <div className="mt-6 rounded-[var(--radius-md)] border border-amber-200/80 bg-amber-50/80 p-4">
              <p className="text-[12px] font-semibold text-amber-900">Alertes ({alertCount})</p>
              <p className="mt-1 text-[11px] text-amber-800">
                Obligations en retard, factures impayées, échéances à 7 jours et pièces manquantes.
              </p>
              <Link
                href="/admin/obligations-formalites"
                className="mt-3 inline-block text-[11px] font-semibold text-amber-900 underline"
              >
                Voir les formalités
              </Link>
            </div>
          )}
        </section>
      </div>
    </PortalPage>
  );
}
