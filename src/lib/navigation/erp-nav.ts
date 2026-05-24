import type { PermissionKey } from "@/src/lib/roles";

export type ErpNavChild = {
  label: string;
  href: string;
  permission: PermissionKey;
};

export type ErpNavItem = {
  label: string;
  href?: string;
  permission: PermissionKey;
  /** Active aussi sur les sous-routes (/missions/[id], etc.) */
  matchSubPaths?: boolean;
  badge?: number;
  children?: ErpNavChild[];
};

export type ErpNavSection = {
  section: string;
  items: ErpNavItem[];
};

/** Menu ERP — structure finale spec étape 3 (0 doublon). */
export const ERP_NAV: ErpNavSection[] = [
  {
    section: "GÉNÉRAL",
    items: [
      { label: "Dashboard", href: "/dashboard", permission: "dashboard", matchSubPaths: false },
      {
        label: "Notifications",
        href: "/dashboard",
        permission: "dashboard",
        badge: 3,
        matchSubPaths: false,
      },
    ],
  },
  {
    section: "CLIENTS & CABINET",
    items: [
      {
        label: "Clients",
        permission: "clients",
        children: [
          { label: "Liste", href: "/clients", permission: "clients" },
          { label: "Dossiers", href: "/clients", permission: "clients" },
          { label: "Import", href: "/clients/import", permission: "clients" },
        ],
      },
      {
        label: "Lettres de mission",
        href: "/missions",
        permission: "missions",
        matchSubPaths: true,
      },
    ],
  },
  {
    section: "FACTURATION",
    items: [
      {
        label: "Facturation",
        permission: "facturation",
        children: [
          { label: "Normale", href: "/erp/facturation/normale", permission: "facturation" },
          { label: "En masse", href: "/erp/facturation/masse", permission: "facturation" },
          { label: "Devis & trésorerie", href: "/erp/facturation/devis", permission: "facturation" },
        ],
      },
    ],
  },
  {
    section: "MISSIONS",
    items: [
      {
        label: "Missions",
        permission: "missions",
        children: [
          { label: "Mes tâches", href: "/missions/mes-taches", permission: "missions" },
          {
            label: "Rapports facturation",
            href: "/missions/rapports/facturation",
            permission: "missions",
          },
        ],
      },
    ],
  },
  {
    section: "COMPTABILITÉ & FISCAL",
    items: [
      {
        label: "Assistant IA",
        href: "/erp/comptabilite/assistant-ia",
        permission: "comptabilite",
      },
      { label: "Rapports", href: "/erp/comptabilite/rapports", permission: "comptabilite" },
      { label: "Conformité Maroc", href: "/conformite", permission: "conformite" },
      { label: "Comptabilité", href: "/erp/comptabilite", permission: "comptabilite", matchSubPaths: true },
      { label: "Commandes", href: "/erp/comptabilite", permission: "comptabilite" },
    ],
  },
  {
    section: "JURIDIQUE",
    items: [
      {
        label: "Actes & formalités",
        href: "/juridique",
        permission: "juridique",
        matchSubPaths: true,
      },
    ],
  },
  {
    section: "RH",
    items: [
      {
        label: "RH",
        permission: "rh",
        children: [
          { label: "Employés", href: "/rh/employes", permission: "rh" },
          { label: "Paie", href: "/rh/paie", permission: "rh" },
          { label: "Congés", href: "/rh/conges", permission: "rh" },
          { label: "Planning", href: "/rh/planning", permission: "rh" },
          { label: "Contrats", href: "/rh/contrats", permission: "rh" },
          { label: "Timesheet", href: "/rh/timesheet", permission: "rh" },
          { label: "Tableau", href: "/rh", permission: "rh" },
        ],
      },
    ],
  },
  {
    section: "GED & ADMIN",
    items: [
      { label: "Documents & OCR", href: "/ged", permission: "ged" },
      { label: "Paramètres", href: "/admin/parametres", permission: "parametres" },
      { label: "Logiciels partenaires", href: "/admin/logiciels", permission: "parametres" },
    ],
  },
];

export function isNavHrefActive(
  href: string,
  pathname: string,
  matchSubPaths = true
): boolean {
  if (pathname === href) return true;
  if (!matchSubPaths || href === "/dashboard") return false;
  if (href === "/erp/comptabilite" && pathname.startsWith("/erp/comptabilite/")) return true;
  if (href === "/clients" && pathname.startsWith("/clients/")) return true;
  return pathname.startsWith(`${href}/`);
}

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  directeur: "Directeur",
  comptable: "Comptable",
  juridique: "Juridique",
  rh: "Ressources humaines",
  employe: "Employé",
  client: "Client",
};
