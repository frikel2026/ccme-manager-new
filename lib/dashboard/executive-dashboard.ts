import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { computeExecutiveAlerts } from "./alerts";
import type { DashboardActivity, DashboardKpis, ExecutiveDashboardData } from "./types";

const OBLIGATION_PENDING_EXCLUDE = "termine,paye,annule,archive";
const DOSSIER_OPEN_STATUSES = "open,in_progress,blocked";

type CountResult = { count: number | null; error: { message: string } | null };

async function safeCount(run: () => PromiseLike<CountResult>): Promise<number> {
  try {
    const { count, error } = await run();
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

function periodStarts() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return {
    monthStart: monthStart.toISOString().slice(0, 10),
    monthStartIso: monthStart.toISOString(),
    prevMonthStartIso: prevMonthStart.toISOString(),
  };
}

function pctChange(current: number, previous: number): number | undefined {
  if (previous === 0) return current > 0 ? 100 : undefined;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function activityHref(module: string, entityId?: string | null): string | undefined {
  const m = module.toLowerCase();
  if (m.includes("client")) return entityId ? `/admin/clients/${entityId}` : "/admin/clients";
  if (m.includes("factur") || m.includes("billing"))
    return entityId ? `/admin/facturation/documents/${entityId}` : "/admin/facturation";
  if (m.includes("oblig") || m.includes("conform"))
    return entityId ? `/admin/obligations/${entityId}` : "/admin/obligations-formalites";
  if (m.includes("jurid") || m.includes("legal") || m.includes("acte"))
    return "/admin/actes-juridiques";
  if (m.includes("comptab")) return "/admin/comptabilite";
  if (m.includes("rh") || m.includes("hr")) return "/admin/hr";
  if (m.includes("ged") || m.includes("document")) return "/admin/ged";
  return undefined;
}

async function loadRecentActivity(
  admin: ReturnType<typeof createAdminClient>,
  limit = 8
): Promise<DashboardActivity[]> {
  const items: DashboardActivity[] = [];

  const { data: auditRows } = await admin
    .from("audit_logs")
    .select("id, module, action, description, entity_id, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  for (const row of auditRows ?? []) {
    items.push({
      id: `audit-${row.id}`,
      title: String(row.description ?? `${row.action} — ${row.module}`),
      module: String(row.module ?? ""),
      href: activityHref(String(row.module ?? ""), row.entity_id as string | null),
      createdAt: String(row.created_at),
    });
  }

  if (items.length >= limit) {
    return items.slice(0, limit);
  }

  const remaining = limit - items.length;
  const [clientsRes, invoicesRes, obligationsRes] = await Promise.all([
    admin
      .from("clients")
      .select("id, raison_sociale, name, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(remaining),
    admin
      .from("invoices")
      .select("id, number, status, total, issue_date, created_at")
      .order("created_at", { ascending: false })
      .limit(remaining),
    admin
      .from("obligations")
      .select("id, title, status, updated_at")
      .order("updated_at", { ascending: false })
      .limit(remaining),
  ]);

  for (const c of clientsRes.data ?? []) {
    items.push({
      id: `client-${c.id}`,
      title: `Client — ${c.raison_sociale ?? c.name ?? "Sans nom"}`,
      description: "Fiche client mise à jour",
      module: "Clients",
      href: `/admin/clients/${c.id}`,
      createdAt: String(c.updated_at ?? c.created_at),
    });
  }

  for (const inv of invoicesRes.data ?? []) {
    const paid = inv.status === "paid";
    items.push({
      id: `invoice-${inv.id}`,
      title: paid
        ? `Facture payée — ${inv.number ?? inv.id}`
        : `Facture — ${inv.number ?? inv.id}`,
      description: paid
        ? `${Number(inv.total ?? 0).toLocaleString("fr-MA")} MAD`
        : `Émise le ${inv.issue_date ?? "—"}`,
      module: "Facturation",
      href: `/admin/facturation/documents/${inv.id}`,
      createdAt: String(inv.created_at ?? inv.issue_date),
    });
  }

  for (const o of obligationsRes.data ?? []) {
    const done = o.status === "termine" || o.status === "paye";
    items.push({
      id: `obligation-${o.id}`,
      title: done ? `Obligation clôturée — ${o.title}` : `Obligation — ${o.title}`,
      module: "Conformité",
      href: `/admin/obligations/${o.id}`,
      createdAt: String(o.updated_at),
    });
  }

  const seen = new Set<string>();
  return items
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })
    .slice(0, limit);
}

const EMPTY_KPIS: DashboardKpis = {
  activeClients: 0,
  openDossiers: 0,
  pendingObligations: 0,
  monthlyRevenue: 0,
  monthlyCollected: 0,
};

export async function loadExecutiveDashboard(): Promise<ExecutiveDashboardData> {
  if (!isSupabaseAdminConfigured()) {
    return {
      source: "unconfigured",
      kpis: EMPTY_KPIS,
      alertCount: 0,
      activities: [],
      moduleMeta: { notificationsUnread: 0 },
    };
  }

  const admin = createAdminClient();
  const { monthStart, monthStartIso, prevMonthStartIso } = periodStarts();
  const openStatuses = DOSSIER_OPEN_STATUSES.split(",");

  try {
    const [
      activeClients,
      newClientsThisMonth,
      newClientsLastMonth,
      dossiersOpen,
      legalDossiersOpen,
      accountingDossiersOpen,
      pendingObligations,
      overdueObligations,
      invoicesMonthRes,
      alerts,
      activities,
      hrUnread,
    ] = await Promise.all([
      safeCount(() =>
        admin.from("clients").select("id", { count: "exact", head: true }).eq("statut_client", "Actif")
      ),
      safeCount(() =>
        admin.from("clients").select("id", { count: "exact", head: true }).gte("created_at", monthStartIso)
      ),
      safeCount(() =>
        admin
          .from("clients")
          .select("id", { count: "exact", head: true })
          .gte("created_at", prevMonthStartIso)
          .lt("created_at", monthStartIso)
      ),
      safeCount(() =>
        admin.from("dossiers").select("id", { count: "exact", head: true }).in("status", openStatuses)
      ),
      safeCount(() =>
        admin.from("legal_dossiers").select("id", { count: "exact", head: true }).neq("status", "cloture")
      ),
      safeCount(() =>
        admin.from("accounting_dossiers").select("id", { count: "exact", head: true }).eq("status", "active")
      ),
      safeCount(() =>
        admin
          .from("obligations")
          .select("id", { count: "exact", head: true })
          .not("status", "in", `(${OBLIGATION_PENDING_EXCLUDE})`)
      ),
      safeCount(() =>
        admin.from("obligations").select("id", { count: "exact", head: true }).eq("status", "en_retard")
      ),
      admin
        .from("invoices")
        .select("total, paid_amount, status, document_type, issue_date")
        .gte("issue_date", monthStart)
        .neq("status", "cancelled"),
      computeExecutiveAlerts(admin),
      loadRecentActivity(admin, 8),
      safeCount(() =>
        admin.from("hr_notifications").select("id", { count: "exact", head: true }).eq("is_read", false)
      ),
    ]);

    const openDossiers = dossiersOpen + legalDossiersOpen + accountingDossiersOpen;

    const monthInvoices = (invoicesMonthRes.data ?? []).filter(
      (i) => (i.document_type as string) !== "credit_note"
    );
    const monthlyRevenue = monthInvoices.reduce((s, i) => s + Number(i.total ?? 0), 0);
    const monthlyCollected = monthInvoices.reduce((s, i) => s + Number(i.paid_amount ?? 0), 0);

    const clientsTrend = pctChange(newClientsThisMonth, newClientsLastMonth);

    const kpis: DashboardKpis = {
      activeClients,
      activeClientsTrend:
        clientsTrend != null ? { value: clientsTrend, label: "nouveaux clients vs mois dernier" } : undefined,
      openDossiers,
      pendingObligations,
      pendingOverdue: overdueObligations,
      monthlyRevenue,
      monthlyCollected,
      monthlyRevenueSub:
        monthlyCollected > 0
          ? `${monthlyCollected.toLocaleString("fr-MA")} MAD encaissés`
          : "Honoraires facturés",
    };

    const alertCount = Math.max(alerts.total, hrUnread);

    return {
      source: "supabase",
      kpis,
      alertCount,
      activities,
      moduleMeta: { notificationsUnread: hrUnread },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur chargement tableau de bord";
    console.error("[executive-dashboard]", message);
    return {
      source: "supabase",
      error: message,
      kpis: EMPTY_KPIS,
      alertCount: 0,
      activities: [],
      moduleMeta: { notificationsUnread: 0 },
    };
  }
}
