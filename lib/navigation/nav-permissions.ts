import type { NavPermission } from "./types";

/** Permission par section racine du menu */
const SECTION_PERMISSIONS: Record<string, NavPermission> = {
  "Tableau de bord": "nav.dashboard",
  "Clients & CRM": "nav.clients",
  "Missions & Timesheet": "nav.dashboard",
  "Obligations & Conformité Maroc": "nav.accounting",
  "Actes Juridiques": "nav.legal",
  "GED & Documents": "nav.documents",
  "Facturation & Paiements": "nav.finance",
  "Ressources Humaines": "nav.hr",
  "Pilotage & Reporting": "nav.dashboard",
  Administration: "nav.admin",
};

export function inferSectionPermission(sectionLabel: string): NavPermission {
  return SECTION_PERMISSIONS[sectionLabel] ?? "nav.dashboard";
}
