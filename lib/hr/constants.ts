import type { HrTaskStatus } from "./types";

export const HR_MODULE_BASE = "/admin/hr";

/** Navigation RH — 6 onglets max (admin back-office) */
export const RH_TABS = [
  { label: "Tableau de bord", href: `${HR_MODULE_BASE}/dashboard` },
  { label: "Collaborateurs", href: `${HR_MODULE_BASE}/employees` },
  { label: "Timesheet", href: `${HR_MODULE_BASE}/timesheets` },
  { label: "Congés & Absences", href: `${HR_MODULE_BASE}/leaves` },
  { label: "Paie", href: "/admin/paie" },
  { label: "Rapports", href: `${HR_MODULE_BASE}/reports` },
] as const;

/** @deprecated Utiliser RH_TABS */
export const HR_NAV_SECTIONS = RH_TABS.map((t) => ({
  href: t.href,
  label: t.label,
  icon: "LayoutDashboard" as const,
}));

export const HR_TASK_STATUS_LABELS: Record<HrTaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  waiting_client: "En attente",
  blocked: "Bloqué",
  reviewed: "En revue",
  completed: "Terminé",
  cancelled: "Annulé",
  archived: "Archivé",
};

export const HR_TASK_STATUS_COLORS: Record<HrTaskStatus, string> = {
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-sky-100 text-sky-800",
  waiting_client: "bg-amber-100 text-amber-800",
  blocked: "bg-red-100 text-red-800",
  reviewed: "bg-violet-100 text-violet-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-gray-100 text-gray-600",
  archived: "bg-gray-100 text-gray-600",
};

export const TIME_CATEGORY_LABELS: Record<string, string> = {
  productive: "Productif",
  non_productive: "Non productif",
  meeting: "Réunion",
  waiting: "Attente",
  rework: "Correction",
  internal: "Interne",
};

export const DEFAULT_ORG_ID = "00000000-0000-4000-8000-000000000001";
