export type DashboardActivity = {
  id: string;
  title: string;
  description?: string;
  module?: string;
  href?: string;
  createdAt: string;
};

export type DashboardKpis = {
  activeClients: number;
  activeClientsTrend?: { value: number; label: string };
  openDossiers: number;
  openDossiersTrend?: { value: number; label: string };
  pendingObligations: number;
  pendingOverdue?: number;
  pendingObligationsTrend?: { value: number; label: string };
  monthlyRevenue: number;
  monthlyCollected: number;
  monthlyRevenueSub?: string;
};

export type ExecutiveDashboardData = {
  source: "supabase" | "unconfigured";
  error?: string;
  kpis: DashboardKpis;
  alertCount: number;
  activities: DashboardActivity[];
  moduleMeta: {
    notificationsUnread: number;
  };
};
