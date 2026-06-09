/** Identifiants d’icônes sérialisables (RSC → Client Components). */
export type ModuleNavIcon =
  | "layout-dashboard"
  | "users-round"
  | "timer"
  | "briefcase"
  | "calendar"
  | "wallet"
  | "bar-chart-3"
  | "file-text"
  | "users"
  | "folder-open"
  | "clipboard-list"
  | "calculator"
  | "receipt"
  | "landmark"
  | "credit-card"
  | "scale"
  | "users";

export type ModuleNavItem = {
  href: string;
  label: string;
  icon: ModuleNavIcon;
  shortLabel?: string;
};

export const HR_MODULE_NAV: ModuleNavItem[] = [
  { href: "/admin/hr/dashboard", label: "Tableau de bord", icon: "layout-dashboard", shortLabel: "Home" },
  { href: "/admin/hr/employees", label: "Effectifs", icon: "users-round" },
  { href: "/admin/hr/timesheets", label: "Timesheet", icon: "timer" },
  { href: "/admin/hr/tasks", label: "Tâches", icon: "briefcase" },
  { href: "/admin/hr/leaves", label: "Congés", icon: "calendar" },
  { href: "/admin/hr/planning", label: "Planning", icon: "calendar" },
  { href: "/admin/hr/payroll", label: "Paie", icon: "wallet" },
  { href: "/admin/hr/code-travail", label: "Code du travail", icon: "file-text" },
  { href: "/admin/hr/analytics", label: "Analytics", icon: "bar-chart-3" },
  { href: "/admin/hr/reports", label: "Rapports", icon: "file-text" },
  { href: "/admin/hr/assignments", label: "Affectations", icon: "users" },
  { href: "/admin/hr/assistant", label: "Assistant IA", icon: "briefcase", shortLabel: "IA" },
];

export const COMPTA_MODULE_NAV: ModuleNavItem[] = [
  { href: "/admin/comptabilite", label: "Vue d'ensemble", icon: "layout-dashboard", shortLabel: "Home" },
  { href: "/admin/comptabilite/collaboration", label: "Collaboration", icon: "users", shortLabel: "Collab" },
  { href: "/admin/comptabilite/demandes", label: "Demandes", icon: "file-text" },
  { href: "/admin/comptabilite/dossiers", label: "Dossiers", icon: "folder-open" },
  { href: "/admin/comptabilite/documents", label: "Documents", icon: "file-text" },
  { href: "/admin/comptabilite/reporting", label: "Reporting", icon: "bar-chart-3" },
];

export const CONFORMITE_MODULE_NAV: ModuleNavItem[] = [
  { href: "/admin/obligations", label: "Pilotage", icon: "layout-dashboard", shortLabel: "Home" },
  { href: "/admin/obligations/liste", label: "Liste obligations", icon: "clipboard-list" },
  { href: "/admin/calendrier-fiscal", label: "Calendrier CGI", icon: "calendar" },
  { href: "/admin/outils-fiscaux", label: "Outils calcul", icon: "calculator", shortLabel: "Calcul" },
  { href: "/admin/baremes-fiscaux", label: "Barèmes", icon: "clipboard-list", shortLabel: "Barèmes" },
  { href: "/admin/code-general-impots", label: "CGI 2026", icon: "file-text", shortLabel: "CGI" },
  { href: "/admin/ras", label: "RAS", icon: "receipt" },
  { href: "/admin/taxes-locales", label: "Taxes locales", icon: "landmark" },
  { href: "/admin/tresorerie", label: "Trésorerie", icon: "credit-card" },
  { href: "/admin/office-change", label: "Office des changes", icon: "scale", shortLabel: "OC" },
];

/** Routes accessibles via palette (hors sidebar) */
export const EXTRA_SEARCH_ROUTES: { href: string; label: string; keywords?: string[] }[] = [
  {
    href: "/admin/assistant",
    label: "CCME Copilot",
    keywords: ["ia", "assistant", "copilot", "chat", "rag"],
  },
  { href: "/admin/facturation/factures/nouveau", label: "Nouvelle facture", keywords: ["créer", "facture"] },
  { href: "/admin/facturation/devis/nouveau", label: "Nouveau devis", keywords: ["créer", "devis"] },
  { href: "/admin/dossiers", label: "Dossiers cabinet", keywords: ["dossier"] },
  { href: "/admin/notifications", label: "Notifications", keywords: ["alerte"] },
  { href: "/admin/hr/costs", label: "Coûts missions", keywords: ["rentabilité"] },
  { href: "/admin/obligations-formalites", label: "Formalités", keywords: ["obligation"] },
  { href: "/admin/staff-productivity", label: "Productivité staff", keywords: ["rh"] },
  { href: "/admin/crm", label: "CRM", keywords: ["client"] },
];
