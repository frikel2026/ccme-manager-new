import type { ComplianceCategory, ObligationStatus } from "./types";

export const COMPLIANCE_BASE = "/admin/obligations";

export const CATEGORY_LABELS: Record<ComplianceCategory, string> = {
  fiscale: "Obligations fiscales",
  sociale: "Obligations sociales",
  juridique: "Obligations juridiques & formalités",
  comptable: "Obligations comptables",
  administrative: "Formalités administratives",
  locale: "Taxes locales",
  office_changes: "Office des Changes",
  cabinet: "Autres missions du cabinet",
};

export const FORMALITIES_BASE = "/admin/obligations-formalites";

export const SUBCATEGORY_LABELS: Record<string, string> = {
  tva: "TVA",
  is: "IS",
  ir: "IR",
  ras: "Retenues à la source",
  autres_fiscales: "Autres déclarations fiscales",
  delai_paiement: "Délai de paiement",
  cnss_paie: "CNSS & paie",
  contrats_rh: "Contrats & attestations",
  ago_annuel: "AGO & comptes annuels",
  registres: "Registres & conservation",
  tenue: "Tenue & saisie",
  etats_financiers: "États financiers",
  cloture: "Clôture & contrôle",
  attestations: "Attestations",
  identifiants: "Identifiants & domiciliation",
  divers_admin: "Demandes diverses",
  tp: "Taxe professionnelle",
  communales: "Taxes communales",
  urbanisme: "Urbanisme & publicité",
  import_export: "Import / Export",
  devises: "Devises & investissements",
};

export const STATUS_LABELS: Record<ObligationStatus, string> = {
  a_preparer: "À préparer",
  en_cours: "En cours",
  attente_client: "En attente client",
  attente_administration: "En attente administration",
  prepare: "Préparé",
  depose: "Déposé",
  paye: "Payé",
  rejete: "Rejeté",
  a_corriger: "À corriger",
  termine: "Clôturé",
  annule: "Annulé",
  documents_manquants: "Documents manquants",
  a_valider: "À valider",
  en_retard: "En retard",
  bloque: "Bloqué",
  archive: "Archivé",
};

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Faible",
  medium: "Normale",
  high: "Haute",
  urgent: "Urgente",
  critical: "Critique",
};

/** Colonnes Kanban workflow principal */
export const KANBAN_STATUSES: ObligationStatus[] = [
  "a_preparer",
  "en_cours",
  "attente_client",
  "attente_administration",
  "prepare",
  "depose",
  "paye",
  "a_corriger",
  "termine",
];

export const STATUS_COLORS: Record<ObligationStatus, string> = {
  a_preparer: "bg-slate-100 text-slate-700",
  en_cours: "bg-sky-100 text-sky-800",
  attente_client: "bg-amber-100 text-amber-800",
  attente_administration: "bg-orange-100 text-orange-800",
  prepare: "bg-indigo-100 text-indigo-800",
  depose: "bg-emerald-100 text-emerald-800",
  paye: "bg-emerald-100 text-emerald-900",
  rejete: "bg-red-100 text-red-800",
  a_corriger: "bg-rose-100 text-rose-800",
  termine: "bg-slate-100 text-slate-600",
  annule: "bg-gray-100 text-gray-500",
  documents_manquants: "bg-amber-100 text-amber-800",
  a_valider: "bg-violet-100 text-violet-800",
  en_retard: "bg-red-100 text-red-900",
  bloque: "bg-orange-100 text-orange-800",
  archive: "bg-gray-100 text-gray-500",
};

export const COMPLIANCE_NAV = [
  { href: `${COMPLIANCE_BASE}`, label: "Hub conformité" },
  { href: `${COMPLIANCE_BASE}/dashboard`, label: "Tableau de bord" },
  { href: `${COMPLIANCE_BASE}/liste`, label: "Échéancier" },
  { href: `${COMPLIANCE_BASE}/liste?category=fiscale`, label: "Fiscal" },
  { href: `${COMPLIANCE_BASE}/liste?category=sociale`, label: "Social" },
  { href: `${COMPLIANCE_BASE}/liste?category=juridique`, label: "Juridique" },
  { href: `${COMPLIANCE_BASE}/liste?category=comptable`, label: "Comptable" },
  { href: `${COMPLIANCE_BASE}/liste?category=administrative`, label: "Administratif" },
  { href: `${COMPLIANCE_BASE}/liste?category=locale`, label: "Taxes locales" },
  { href: `${COMPLIANCE_BASE}/liste?category=office_changes`, label: "Office des Changes" },
] as const;
