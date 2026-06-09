/**
 * Navigation ERP — structure consolidée, tous les modules actifs (sans badge BETA bloquant).
 */

import { STAFF_ACCOUNTS_LABEL, STAFF_ENTITY_LABEL } from "@/lib/hr/terminology";

export type NavRole =
  | "admin"
  | "directeur"
  | "comptable"
  | "juridique"
  | "rh"
  | "employe"
  | "client";

export type NavigationStatus = "active" | "beta" | "hidden";

export type NavigationItem = {
  label: string;
  href?: string;
  icon?: string;
  children?: NavigationItem[];
  roles?: NavRole[];
  featureKey?: string;
  status?: NavigationStatus;
};

const ALL_STAFF: NavRole[] = [
  "admin",
  "directeur",
  "comptable",
  "juridique",
  "rh",
  "employe",
];

/** Navigation principale */
export const NAVIGATION: NavigationItem[] = [
  {
    label: "Tableau de bord",
    icon: "LayoutDashboard",
    href: "/admin/dashboard",
    roles: ALL_STAFF,
  },
  {
    label: "Clients & dossiers",
    icon: "Users",
    roles: ALL_STAFF,
    children: [
      { label: "Portefeuille clients", href: "/admin/clients", icon: "Users" },
      { label: "Nouveau client", href: "/admin/clients/new", icon: "UserPlus" },
      { label: "CRM & contacts", href: "/admin/clients/crm", icon: "Handshake" },
      { label: "Import Excel", href: "/admin/clients/import", icon: "FileSpreadsheet" },
      { label: "Dossiers cabinet", href: "/admin/dossiers", icon: "FolderOpen" },
      { label: "Facturation en masse", href: "/admin/clients/facturation-masse", icon: "FileSpreadsheet" },
    ],
  },
  {
    label: "Missions & temps",
    icon: "Briefcase",
    roles: ALL_STAFF,
    children: [
      { label: "Missions", href: "/admin/cabinet/missions", icon: "FileSignature" },
      { label: "Modèles mission", href: "/admin/cabinet/missions/modeles", icon: "FileText" },
      { label: "Génération IA", href: "/admin/cabinet/missions/generation", icon: "Sparkles" },
      { label: "Timesheet", href: "/admin/hr/timesheets", icon: "Timer" },
      { label: "Tâches", href: "/admin/hr/tasks", icon: "CheckSquare" },
      { label: "Affectations", href: "/admin/hr/assignments", icon: "Building2" },
    ],
  },
  {
    label: "Conformité & fiscal",
    icon: "ClipboardList",
    roles: ALL_STAFF,
    children: [
      { label: "Pilotage obligations", href: "/admin/obligations", icon: "LayoutDashboard" },
      { label: "Liste obligations", href: "/admin/obligations/liste", icon: "ClipboardList" },
      { label: "Calendrier CGI", href: "/admin/calendrier-fiscal", icon: "Calendar" },
      { label: "Outils de calcul", href: "/admin/outils-fiscaux", icon: "Calculator" },
      { label: "Barèmes fiscaux", href: "/admin/baremes-fiscaux", icon: "BookOpen" },
      { label: "CGI 2026", href: "/admin/code-general-impots", icon: "ScrollText" },
      { label: "RAS", href: "/admin/ras", icon: "Receipt" },
      { label: "Taxes locales", href: "/admin/taxes-locales", icon: "Landmark" },
      { label: "Trésorerie", href: "/admin/tresorerie", icon: "CreditCard" },
      { label: "Office des changes", href: "/admin/office-change", icon: "Scale" },
    ],
  },
  {
    label: "Juridique",
    icon: "Scale",
    roles: ALL_STAFF,
    children: [
      { label: "Centre juridique", href: "/admin/actes-juridiques/hub", icon: "LayoutGrid" },
      { label: "Conformité AGO", href: "/admin/actes-juridiques/ago-conformite", icon: "ShieldCheck" },
      { label: "Attestations & visa", href: "/admin/actes-juridiques/attestations", icon: "FileCheck" },
      { label: "Réclamations", href: "/admin/actes-juridiques/reclamations-demandes", icon: "Mail" },
      { label: "Consultation IA", href: "/admin/actes-juridiques/consultation", icon: "Sparkles" },
      { label: "Banque documentaire", href: "/admin/actes-juridiques/banque-documentaire", icon: "FileText" },
      { label: "Nouveau dossier", href: "/admin/actes-juridiques/creer-dossier", icon: "FolderOpen" },
      { label: "Coffre documents", href: "/admin/actes-juridiques/coffre-documents", icon: "Archive" },
      {
        label: "Migration legacy",
        href: "/admin/actes-juridiques/banque-documentaire?from=legacy-modeles",
        icon: "ArrowRightLeft",
        status: "hidden",
      },
    ],
  },
  {
    label: "Documents",
    icon: "FolderOpen",
    roles: ALL_STAFF,
    children: [
      { label: "Bibliothèque", href: "/admin/documents", icon: "FolderOpen" },
      { label: "GED", href: "/admin/ged", icon: "Archive" },
      { label: "Coffre-fort", href: "/admin/coffre-fort", icon: "Shield" },
    ],
  },
  {
    label: "Facturation",
    icon: "Receipt",
    roles: ALL_STAFF,
    href: "/admin/facturation",
    children: [
      { label: "Tableau de bord", href: "/admin/facturation", icon: "LayoutDashboard" },
      { label: "Devis", href: "/admin/facturation/devis", icon: "ScrollText" },
      { label: "Factures", href: "/admin/facturation/factures", icon: "Receipt" },
      { label: "Paiements", href: "/admin/facturation/paiements", icon: "Bell" },
      { label: "Reçus", href: "/admin/facturation/recus", icon: "FileCheck" },
      { label: "Articles", href: "/admin/facturation/articles", icon: "Package" },
      { label: "Catalogue services", href: "/admin/catalogue-services", icon: "Briefcase" },
      { label: "Stock", href: "/admin/facturation/stock", icon: "Package" },
      { label: "Achats & dépenses", href: "/admin/facturation/achats-depenses", icon: "Package" },
      { label: "Reporting", href: "/admin/facturation/reporting", icon: "BarChart3" },
      { label: "Paramètres", href: "/admin/facturation/parametres", icon: "Settings" },
    ],
  },
  {
    label: "Comptabilité",
    icon: "Landmark",
    roles: ALL_STAFF,
    children: [
      { label: "Vue d'ensemble", href: "/admin/comptabilite", icon: "LayoutDashboard" },
      { label: "Collaboration & pré-compta", href: "/admin/comptabilite/collaboration", icon: "Users" },
      { label: "Demandes", href: "/admin/comptabilite/demandes", icon: "FileText" },
      { label: "Dossiers", href: "/admin/comptabilite/dossiers", icon: "FolderOpen" },
      { label: "Documents", href: "/admin/comptabilite/documents", icon: "FileText" },
      { label: "Reporting", href: "/admin/comptabilite/reporting", icon: "BarChart3" },
    ],
  },
  {
    label: "Ressources humaines",
    icon: "UsersRound",
    roles: ALL_STAFF,
    children: [
      { label: "Performance", href: "/admin/hr/dashboard", icon: "LayoutDashboard" },
      { label: STAFF_ENTITY_LABEL, href: "/admin/hr/employees", icon: "UsersRound" },
      { label: "Congés", href: "/admin/hr/leaves", icon: "Calendar" },
      { label: "Planning", href: "/admin/hr/planning", icon: "CalendarDays" },
      { label: "Paie & bulletins", href: "/admin/hr/payroll", icon: "Wallet" },
      { label: "Code du travail", href: "/admin/hr/code-travail", icon: "ScrollText" },
      { label: "Paie cabinet", href: "/admin/paie", icon: "Banknote" },
      { label: "Assistant IA", href: "/admin/hr/assistant", icon: "Bot" },
    ],
  },
  {
    label: "Pilotage",
    icon: "BarChart3",
    roles: ALL_STAFF,
    children: [
      { label: "Analytics RH", href: "/admin/hr/analytics", icon: "TrendingUp" },
      { label: "Rapports clients", href: "/admin/hr/reports", icon: "Building2" },
      { label: "Coûts missions", href: "/admin/hr/costs", icon: "TrendingUp" },
      { label: "Reporting facturation", href: "/admin/facturation/reporting", icon: "Receipt" },
    ],
  },
  {
    label: "Administration",
    icon: "Settings",
    roles: ["admin"],
    children: [
      { label: STAFF_ACCOUNTS_LABEL, href: "/admin/users", icon: "KeyRound" },
      { label: "Permissions", href: "/admin/permissions", icon: "Shield" },
      { label: "Paramètres", href: "/admin/settings", icon: "Settings" },
      { label: "Journal d'activité", href: "/admin/settings/logs", icon: "ScrollText" },
      { label: "Notifications", href: "/admin/notifications", icon: "Bell" },
    ],
  },
];

export const GLOBAL_NAV_ACTIONS = {
  assistantIa: {
    label: "CCME Copilot",
    href: "/admin/assistant",
    icon: "Bot",
    roles: ALL_STAFF,
    status: "active" as NavigationStatus,
  },
} satisfies Record<string, NavigationItem & { href: string }>;
