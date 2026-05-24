/**
 * Source de vérité — navigation ERP CCME Manager (admin + ERP).
 * Consommée par lib/navigation/build-sidebar-nav.ts pour le sidebar admin.
 */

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

/** URLs de navigation uniquement — ne jamais utiliser comme valeur UUID Supabase */
const FISC = (sub: string, view?: string) =>
  `/admin/obligations/liste?category=fiscale&subcategory=${sub}${view ? `&view=${view}` : ""}`;

/** URLs de navigation uniquement — ne jamais utiliser comme valeur UUID Supabase */
const SOCIAL = (sub?: string) =>
  sub
    ? `/admin/obligations/liste?category=sociale&subcategory=${sub}`
    : `/admin/obligations/liste?category=sociale`;

/** Navigation principale — 10 sections ERP */
export const NAVIGATION: NavigationItem[] = [
  {
    label: "Tableau de bord",
    icon: "LayoutDashboard",
    href: "/admin/dashboard",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
  },
  {
    label: "Clients & CRM",
    icon: "Users",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Liste clients", href: "/admin/clients", icon: "Users" },
      { label: "Nouveau client", href: "/admin/clients/new", icon: "UserPlus" },
      { label: "Dossiers ouverts", href: "/admin/dossiers", icon: "FolderOpen" },
      { label: "Contacts & CRM", href: "/admin/clients/crm", icon: "Handshake" },
      { label: "Import Excel", href: "/admin/clients/import", icon: "FileSpreadsheet" },
      {
        label: "Identifiants DGI / CNSS / ANAPEC",
        href: "/admin/clients",
        icon: "KeyRound",
        status: "beta",
        featureKey: "client-portal-credentials",
      },
      {
        label: "Obligations attachées au client",
        href: "/admin/obligations/liste",
        icon: "ClipboardList",
      },
    ],
  },
  {
    label: "Missions & Timesheet",
    icon: "Briefcase",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      {
        label: "Missions",
        href: "/admin/cabinet/missions",
        icon: "FileSignature",
        children: [
          { label: "Liste missions", href: "/admin/cabinet/missions" },
          { label: "Modèles", href: "/admin/cabinet/missions/modeles" },
          { label: "Génération IA", href: "/admin/cabinet/missions/generation" },
        ],
      },
      { label: "Tâches collaborateurs", href: "/admin/hr/tasks", icon: "CheckSquare" },
      { label: "Temps facturable", href: "/admin/hr/timesheets", icon: "Timer" },
      { label: "Validation timesheet", href: "/admin/hr/timesheets", icon: "Clock" },
      { label: "Suivi par client", href: "/admin/hr/assignments", icon: "Building2" },
      { label: "Suivi par collaborateur", href: "/admin/hr/employees", icon: "UsersRound" },
    ],
  },
  {
    label: "Obligations & Conformité Maroc",
    icon: "ClipboardList",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Pilotage conformité", href: "/admin/obligations", icon: "LayoutDashboard" },
      { label: "Calendrier fiscal", href: "/admin/calendrier-fiscal", icon: "Calendar" },
      {
        label: "Fiscal",
        icon: "Receipt",
        children: [
          { label: "TVA", href: FISC("tva") },
          { label: "IS", href: FISC("is") },
          { label: "IR", href: FISC("ir") },
          { label: "RAS", href: "/admin/ras" },
          { label: "Taxe professionnelle", href: FISC("tp"), status: "beta" },
          { label: "Taxes locales", href: "/admin/taxes-locales" },
          { label: "Déclarations diverses", href: "/admin/obligations/liste?category=fiscale" },
        ],
      },
      {
        label: "Social",
        icon: "UsersRound",
        children: [
          { label: "CNSS", href: SOCIAL() },
          { label: "AMO", href: SOCIAL("amo") },
          { label: "CIMR", href: SOCIAL("cimr") },
          { label: "ANAPEC", href: SOCIAL("anapec"), status: "beta" },
          { label: "Déclarations sociales", href: SOCIAL() },
        ],
      },
      {
        label: "Juridique",
        icon: "Scale",
        children: [
          { label: "AGO annuelle", href: "/admin/obligations/liste?category=juridique&subcategory=ago", status: "beta" },
          { label: "Approbation des comptes", href: "/admin/obligations/liste?category=juridique&subcategory=approbation", status: "beta" },
          { label: "Dépôt légal", href: "/admin/obligations/liste?category=juridique&subcategory=depot-legal", status: "beta" },
          { label: "Registre de commerce", href: "/admin/actes-juridiques", status: "beta" },
        ],
      },
      {
        label: "Office de Change",
        icon: "Landmark",
        children: [
          { label: "Déclarations import/export", href: "/admin/office-change", status: "beta" },
          { label: "Comptes convertibles", href: "/admin/office-change", status: "hidden" },
          { label: "Suivi réglementaire", href: "/admin/office-change", status: "hidden" },
        ],
      },
      {
        label: "Administratif",
        icon: "FileCheck",
        children: [
          { label: "Attestations", href: "/admin/obligations/liste?category=administratif", status: "beta" },
          { label: "Réclamations", href: "/admin/obligations/liste?category=administratif&subcategory=reclamations", status: "hidden" },
          { label: "Demandes diverses", href: "/admin/obligations/liste?category=administratif", status: "hidden" },
          { label: "Courriers administratifs", href: "/admin/documents", status: "beta" },
        ],
      },
    ],
  },
  {
    label: "Actes Juridiques",
    icon: "Scale",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Actes juridiques", href: "/admin/actes-juridiques", icon: "Scale" },
      { label: "Modèles d'actes", href: "/admin/modeles-actes", icon: "FileText" },
      { label: "Variables & champs", href: "/admin/actes-juridiques/variables", icon: "Tag" },
      { label: "Génération IA", href: "/admin/templates", icon: "Sparkles" },
    ],
  },
  {
    label: "GED & Documents",
    icon: "FolderOpen",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Documents", href: "/admin/documents", icon: "FolderOpen" },
      { label: "GED avancée", href: "/admin/ged", icon: "Archive" },
      { label: "Coffre-fort", href: "/admin/coffre-fort", icon: "Shield" },
    ],
  },
  {
    label: "Facturation & Paiements",
    icon: "Receipt",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Vue facturation", href: "/admin/facturation", icon: "LayoutDashboard" },
      { label: "Factures", href: "/admin/facturation/factures", icon: "Receipt" },
      { label: "Facturation normale", href: "/admin/facturation", icon: "FileText" },
      { label: "Facturation en masse", href: "/admin/clients/facturation-masse", icon: "FileSpreadsheet" },
      { label: "Devis", href: "/admin/facturation/devis", icon: "ScrollText" },
      {
        label: "Honoraires mensuels",
        href: "/admin/facturation",
        icon: "CalendarDays",
        status: "beta",
        featureKey: "honoraires-mensuels",
      },
      {
        label: "Prime bilan",
        href: "/admin/facturation",
        icon: "Banknote",
        status: "hidden",
      },
      {
        label: "Honoraires extra",
        href: "/admin/clients",
        icon: "Wallet",
        status: "beta",
        featureKey: "honoraires-extra",
      },
      { label: "Rappels de paiement", href: "/admin/facturation/paiements", icon: "Bell" },
      {
        label: "Paiement en ligne CMI",
        href: "/admin/facturation/paiements",
        icon: "CreditCard",
        status: "beta",
        featureKey: "cmi-payment",
      },
      { label: "Accusés de règlement", href: "/admin/facturation/recus", icon: "FileCheck" },
      { label: "Commandes", href: "/admin/facturation/achats-depenses", icon: "Package" },
    ],
  },
  {
    label: "Ressources Humaines",
    icon: "UsersRound",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Collaborateurs", href: "/admin/hr/employees", icon: "UsersRound" },
      { label: "Contrats", href: "/admin/hr/employees", icon: "FileText", status: "beta" },
      { label: "Congés & absences", href: "/admin/hr/leaves", icon: "Calendar" },
      { label: "Planning", href: "/admin/hr/planning", icon: "CalendarDays" },
      { label: "Évaluation", href: "/admin/hr/dashboard", icon: "BarChart3", status: "hidden" },
      { label: "Primes", href: "/admin/hr/payroll", icon: "Banknote", status: "hidden" },
      { label: "Paie interne cabinet", href: "/admin/paie", icon: "Wallet" },
    ],
  },
  {
    label: "Pilotage & Reporting",
    icon: "BarChart3",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"],
    children: [
      { label: "Rapport par client", href: "/admin/hr/reports", icon: "Building2" },
      { label: "Rapport par collaborateur", href: "/admin/hr/analytics", icon: "UsersRound" },
      { label: "Rentabilité missions", href: "/admin/hr/costs", icon: "TrendingUp" },
      { label: "État des obligations", href: "/admin/obligations", icon: "ClipboardList" },
      { label: "État facturation", href: "/admin/facturation/reporting", icon: "Receipt" },
      { label: "Performance cabinet", href: "/admin/staff-productivity", icon: "LayoutDashboard" },
    ],
  },
  {
    label: "Administration",
    icon: "Settings",
    roles: ["admin"],
    children: [
      { label: "Utilisateurs", href: "/admin/users", icon: "Users" },
      { label: "Rôles & permissions", href: "/admin/permissions", icon: "Shield" },
      { label: "Paramètres cabinet", href: "/admin/settings", icon: "Settings" },
      { label: "Modèles documents", href: "/admin/templates", icon: "FileText" },
      {
        label: "Templates emails",
        href: "/admin/settings",
        icon: "Mail",
        status: "beta",
        featureKey: "email-templates",
      },
      {
        label: "Logiciels partenaires",
        href: "/admin/settings",
        icon: "Handshake",
        status: "beta",
        featureKey: "partner-software",
      },
      { label: "Journal d'activité", href: "/admin/settings/logs", icon: "ScrollText" },
    ],
  },
];

/** Liens globaux hors groupes (header sidebar) */
export const GLOBAL_NAV_ACTIONS = {
  assistantIa: {
    label: "Assistant IA",
    href: "/admin/hr/assistant",
    icon: "Bot",
    roles: ["admin", "directeur", "comptable", "juridique", "rh", "employe"] as NavRole[],
    status: "active" as NavigationStatus,
  },
} satisfies Record<string, NavigationItem & { href: string }>;
