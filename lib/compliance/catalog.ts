import type { CatalogEntry, ComplianceCategory, ObligationFrequency } from "./types";

/**
 * Le référentiel des obligations client contient uniquement les obligations
 * récurrentes ou périodiques. Les opérations ponctuelles sont traitées dans
 * leurs modules spécialisés (Actes juridiques, Administration, RH/Paie, etc.).
 */

function recurring(
  code: string,
  label: string,
  category: ComplianceCategory,
  subcategory: string,
  frequency: ObligationFrequency,
  opts: Partial<CatalogEntry> = {}
): CatalogEntry {
  return {
    code,
    label,
    category,
    subcategory,
    frequency,
    isRecurring: true,
    filingPlatform: category === "sociale" ? "CNSS / DAMANCOM" : category === "locale" ? "Commune / Trésorerie" : category === "office_changes" ? "Office des Changes" : "DGI / SIMPL",
    ...opts,
  };
}

function oneOff(
  code: string,
  label: string,
  category: ComplianceCategory,
  subcategory: string,
  opts: Partial<CatalogEntry> = {}
): CatalogEntry {
  return {
    code,
    label,
    category,
    subcategory,
    frequency: "one_off",
    isRecurring: false,
    filingPlatform: category === "sociale" ? "CNSS / DAMANCOM" : "DGI / SIMPL",
    ...opts,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// OBLIGATIONS RÉCURRENTES — affichées dans la fiche client
// ═══════════════════════════════════════════════════════════════════════════

const FISCALES_RECURRING: CatalogEntry[] = [
  // TVA
  recurring("tva_mensuelle", "TVA mensuelle", "fiscale", "tva", "monthly", { dueDay: 20, legalBasis: "CGI art. 109+" }),
  recurring("tva_trimestrielle", "TVA trimestrielle", "fiscale", "tva", "quarterly", { dueDay: 20 }),
  recurring("tva_annuelle", "Déclaration TVA annuelle", "fiscale", "tva", "annual", { dueDay: 31 }),
  recurring("ras_tva", "RAS TVA", "fiscale", "tva", "monthly", { dueDay: 31 }),

  // IS
  recurring("is_acompte", "Acomptes provisionnels IS", "fiscale", "is", "quarterly", { dueDay: 31 }),
  recurring("is_annuel", "IS annuel", "fiscale", "is", "annual", { dueDay: 31 }),
  recurring("is_reliquat", "Reliquat IS", "fiscale", "is", "annual"),
  recurring("cotisation_minimale", "Cotisation minimale", "fiscale", "is", "annual", { dueDay: 31 }),
  recurring("liasse_fiscale", "Liasse fiscale annuelle", "fiscale", "is", "annual", { dueDay: 31 }),
  recurring("resultat_fiscal", "Tableau de résultat fiscal", "fiscale", "is", "annual", { dueDay: 31 }),

  // IR
  recurring("ir_professionnel", "IR professionnel", "fiscale", "ir", "annual"),
  recurring("ir_salarial", "IR salarial", "fiscale", "ir", "monthly", { dueDay: 30 }),
  recurring("ir_foncier", "IR foncier périodique", "fiscale", "ir", "annual"),

  // RAS
  recurring("ras_remunerations_tiers", "RAS rémunérations allouées à des tiers", "fiscale", "ras", "monthly"),
  recurring("ras_salaires", "RAS salaires", "fiscale", "ras", "monthly", { dueDay: 30 }),
  recurring("ras_dividendes", "RAS dividendes / produits actions", "fiscale", "ras", "annual"),
  recurring("ras_honoraires", "RAS honoraires", "fiscale", "ras", "monthly", { dueDay: 30 }),
  recurring("ras_ir_foncier", "RAS - IR foncier", "fiscale", "ras", "monthly", { dueDay: 30, filingPlatform: "SIMPL" }),
  recurring("ras_placements", "RAS placements à revenu fixe", "fiscale", "ras", "monthly"),

  // Déclarations périodiques
  recurring("etat_9421", "État 9421", "fiscale", "autres_fiscales", "annual", { dueDay: 28 }),
  recurring("decl_traitements_salaires", "Déclaration des traitements et salaires", "fiscale", "autres_fiscales", "annual"),
  recurring("decl_honoraires", "Déclaration des honoraires", "fiscale", "autres_fiscales", "annual"),
  recurring("decl_remunerations_tiers", "Déclaration des rémunérations versées aux tiers", "fiscale", "autres_fiscales", "annual"),
  recurring("decl_ca", "Déclaration du chiffre d'affaires", "fiscale", "autres_fiscales", "annual"),
  recurring("decl_gasoil", "Déclaration gasoil", "fiscale", "autres_fiscales", "monthly"),
  recurring("delai_paiement", "Délai de paiement trimestriel", "fiscale", "delai_paiement", "quarterly", { dueDay: 20 }),
  recurring("taxe_professionnelle_fiscale", "Taxe professionnelle (ex-Patente)", "fiscale", "autres_fiscales", "annual"),
];

const SOCIALES_RECURRING: CatalogEntry[] = [
  recurring("cnss_mensuelle", "CNSS déclaration mensuelle", "sociale", "cnss_paie", "monthly", { dueDay: 10, filingPlatform: "CNSS / DAMANCOM" }),
  recurring("paiement_cnss", "CNSS paiement mensuel", "sociale", "cnss_paie", "monthly", { dueDay: 10 }),
  recurring("amo", "AMO", "sociale", "cnss_paie", "monthly"),
  recurring("cimr", "CIMR", "sociale", "cnss_paie", "monthly"),
  recurring("accident_travail", "Assurance accident du travail", "sociale", "cnss_paie", "annual"),
  recurring("paie_mensuelle", "Paie mensuelle", "sociale", "cnss_paie", "monthly"),
  recurring("bulletins_paie", "Bulletins de paie", "sociale", "cnss_paie", "monthly"),
  recurring("livre_paie", "Livre de paie", "sociale", "cnss_paie", "monthly"),
  recurring("declarations_sociales", "Déclarations sociales périodiques", "sociale", "cnss_paie", "monthly"),
  recurring("anapec_suivi", "Suivi ANAPEC", "sociale", "cnss_paie", "monthly"),
  recurring("registre_personnel", "Registre du personnel", "sociale", "contrats_rh", "annual"),
  recurring("suivi_contrats_salaries", "Suivi contrats salariés", "sociale", "contrats_rh", "annual"),
  recurring("medecine_travail", "Médecine du travail", "sociale", "contrats_rh", "annual"),
];

const JURIDIQUES_RECURRING: CatalogEntry[] = [
  recurring("ago_annuelle", "AGO annuelle", "juridique", "ago_annuel", "annual", { legalBasis: "Loi 5-96 / statuts" }),
  recurring("approbation_comptes", "Approbation des comptes", "juridique", "ago_annuel", "annual"),
  recurring("affectation_resultat", "Affectation du résultat", "juridique", "ago_annuel", "annual"),
  recurring("depot_etats_synthese", "Dépôt légal des états de synthèse", "juridique", "ago_annuel", "annual", { filingPlatform: "OMPIC / RC" }),
  recurring("rapport_gestion", "Rapport de gestion", "juridique", "ago_annuel", "annual"),
  recurring("registre_assemblees", "Registre des assemblées", "juridique", "registres", "annual"),
  recurring("registre_associes", "Registre des associés", "juridique", "registres", "annual"),
  recurring("dossier_juridique_permanent", "Tenue du dossier juridique permanent", "juridique", "registres", "annual"),
  recurring("maj_dossier_juridique", "Mise à jour annuelle du dossier juridique", "juridique", "registres", "annual"),
  recurring("conventions_reglementees", "Conventions réglementées", "juridique", "ago_annuel", "annual"),
  recurring("suivi_pouvoirs_delegations", "Suivi des pouvoirs et délégations de signature", "juridique", "registres", "annual"),
  recurring("publication_legale_annuelle", "Publication légale annuelle", "juridique", "ago_annuel", "annual", { filingPlatform: "Journal officiel / BO" }),
];

const COMPTABLES_RECURRING: CatalogEntry[] = [
  recurring("tenue_comptable_mensuelle", "Tenue comptable mensuelle", "comptable", "tenue", "monthly"),
  recurring("tenue_comptable_trimestrielle", "Tenue comptable trimestrielle", "comptable", "tenue", "quarterly"),
  recurring("supervision_comptable", "Supervision comptable", "comptable", "tenue", "monthly"),
  recurring("situation_periodique", "Situation comptable périodique", "comptable", "tenue", "quarterly"),
  recurring("rapprochement_bancaire", "Rapprochement bancaire", "comptable", "tenue", "monthly"),
  recurring("bilan_annuel", "Bilan annuel", "comptable", "etats_financiers", "annual"),
  recurring("grand_livre", "Grand livre", "comptable", "etats_financiers", "monthly"),
  recurring("balance", "Balance", "comptable", "etats_financiers", "monthly"),
  recurring("journal_comptable", "Journaux comptables", "comptable", "etats_financiers", "monthly"),
  recurring("etats_synthese", "États de synthèse", "comptable", "etats_financiers", "annual"),
  recurring("inventaire_annuel", "Inventaire annuel", "comptable", "cloture", "annual"),
  recurring("suivi_immobilisations", "Suivi immobilisations", "comptable", "cloture", "annual"),
  recurring("suivi_fournisseurs", "Suivi fournisseurs", "comptable", "tenue", "monthly"),
  recurring("suivi_clients_compta", "Suivi clients", "comptable", "tenue", "monthly"),
];

const LOCALES_RECURRING: CatalogEntry[] = [
  recurring("taxe_professionnelle", "Taxe professionnelle", "locale", "tp", "annual", { dueDay: 30 }),
  recurring("taxe_services_communaux", "Taxe de services communaux", "locale", "communales", "annual"),
  recurring("taxe_habitation", "Taxe d'habitation", "locale", "communales", "annual"),
  recurring("taxe_tnb", "Taxe sur les terrains non bâtis", "locale", "communales", "annual"),
  recurring("taxe_debits_boissons", "Taxe de débit de boissons", "locale", "communales", "annual"),
  recurring("taxe_terrasses", "Taxe sur terrasse", "locale", "urbanisme", "annual"),
  recurring("taxe_enseignes", "Taxe sur enseignes / panneaux publicitaires", "locale", "urbanisme", "annual"),
  recurring("taxe_sejour", "Taxe de séjour", "locale", "communales", "annual"),
];

const OFFICE_CHANGES_RECURRING: CatalogEntry[] = [
  recurring("suivi_import", "Suivi opérations import", "office_changes", "import_export", "monthly", { filingPlatform: "Office des Changes" }),
  recurring("suivi_export", "Suivi opérations export", "office_changes", "import_export", "monthly", { filingPlatform: "Office des Changes" }),
  recurring("decl_creances_etrangers", "Déclaration créances clients étrangers", "office_changes", "devises", "quarterly", { filingPlatform: "Office des Changes" }),
  recurring("decl_dettes_fournisseurs_etrangers", "Déclaration dettes fournisseurs étrangers", "office_changes", "devises", "quarterly", { filingPlatform: "Office des Changes" }),
  recurring("suivi_rapatriement_devises", "Suivi rapatriement devises", "office_changes", "devises", "monthly", { filingPlatform: "Office des Changes" }),
  recurring("suivi_comptes_devises", "Suivi comptes en devises", "office_changes", "devises", "monthly", { filingPlatform: "Office des Changes" }),
  recurring("suivi_investissements_etrangers", "Suivi investissements étrangers", "office_changes", "devises", "quarterly", { filingPlatform: "Office des Changes" }),
  recurring("dossier_office_changes", "Dossier Office des Changes récurrent", "office_changes", "devises", "annual", { filingPlatform: "Office des Changes" }),
];

// ═══════════════════════════════════════════════════════════════════════════
// OPÉRATIONS PONCTUELLES — NE PAS afficher dans la fiche client
// Conservées pour référence interne mais marquées isRecurring: false
// ═══════════════════════════════════════════════════════════════════════════

const ONE_OFF_OPERATIONS: CatalogEntry[] = [
  // Fiscales ponctuelles → Module Administration / Dossiers fiscaux
  oneOff("attestation_fiscale", "Demande d'attestation fiscale", "fiscale", "autres_fiscales"),
  oneOff("reclamation_fiscale", "Réclamation fiscale ponctuelle", "fiscale", "autres_fiscales"),
  oneOff("degrevement", "Demande de dégrèvement", "fiscale", "autres_fiscales"),
  oneOff("remise_gracieuse", "Demande de remise gracieuse", "fiscale", "autres_fiscales"),
  oneOff("notification_fiscale", "Réponse à notification fiscale", "fiscale", "autres_fiscales"),
  oneOff("controle_fiscal", "Contrôle fiscal", "fiscale", "autres_fiscales"),
  oneOff("regularisation_fiscale", "Régularisation exceptionnelle", "fiscale", "autres_fiscales"),
  oneOff("decl_rectificative", "Déclaration rectificative ponctuelle", "fiscale", "autres_fiscales"),

  // Sociales ponctuelles → Module RH / Paie
  oneOff("decl_embauche", "Déclaration entrée salarié", "sociale", "contrats_rh"),
  oneOff("decl_depart", "Déclaration sortie salarié", "sociale", "contrats_rh"),
  oneOff("solde_tout_compte", "Solde de tout compte", "sociale", "contrats_rh"),
  oneOff("attestation_travail", "Attestation de travail ponctuelle", "sociale", "contrats_rh"),
  oneOff("attestation_salaire", "Attestation de salaire ponctuelle", "sociale", "contrats_rh"),
  oneOff("contrat_travail_ponctuel", "Contrat de travail ponctuel", "sociale", "contrats_rh"),

  // Administratives ponctuelles → Module Administration
  oneOff("demande_attestation_admin", "Demande d'attestation", "administrative", "divers_admin"),
  oneOff("reclamation_admin", "Réclamation administrative", "administrative", "divers_admin"),
  oneOff("courrier_admin", "Courrier administratif", "administrative", "divers_admin"),
  oneOff("notification_admin", "Réponse à notification", "administrative", "divers_admin"),
  oneOff("regularisation_admin", "Demande de régularisation", "administrative", "divers_admin"),

  // Taxes locales ponctuelles
  oneOff("reclamation_locale", "Réclamation taxe locale", "locale", "communales"),
  oneOff("taxe_construction", "Taxe opérations de construction", "locale", "urbanisme"),
  oneOff("taxe_lotissement", "Taxe lotissement", "locale", "urbanisme"),

  // Office des Changes ponctuelles
  oneOff("autorisation_oc", "Autorisation ponctuelle Office des Changes", "office_changes", "devises", { filingPlatform: "Office des Changes" }),
  oneOff("regularisation_oc", "Régularisation ponctuelle Office des Changes", "office_changes", "devises", { filingPlatform: "Office des Changes" }),
];

// ═══════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

/** Catalogue complet — toutes les obligations référencées */
export const MOROCCAN_OBLIGATION_CATALOG: CatalogEntry[] = [
  ...FISCALES_RECURRING,
  ...SOCIALES_RECURRING,
  ...JURIDIQUES_RECURRING,
  ...COMPTABLES_RECURRING,
  ...LOCALES_RECURRING,
  ...OFFICE_CHANGES_RECURRING,
  ...ONE_OFF_OPERATIONS,
];

/** Uniquement les obligations récurrentes — pour la fiche client et les échéances */
export function getRecurringObligations(): CatalogEntry[] {
  return MOROCCAN_OBLIGATION_CATALOG.filter((o) => o.isRecurring);
}

/** Obligations récurrentes filtrées par catégorie */
export function getRecurringByCategory(category: ComplianceCategory): CatalogEntry[] {
  return MOROCCAN_OBLIGATION_CATALOG.filter((o) => o.isRecurring && o.category === category);
}

export function getCatalogByCategory(category: ComplianceCategory): CatalogEntry[] {
  return MOROCCAN_OBLIGATION_CATALOG.filter((c) => c.category === category);
}

export function getCatalogBySubcategory(subcategory: string): CatalogEntry[] {
  return MOROCCAN_OBLIGATION_CATALOG.filter((c) => c.subcategory === subcategory);
}

export function findCatalogEntry(code: string): CatalogEntry | undefined {
  return MOROCCAN_OBLIGATION_CATALOG.find((c) => c.code === code);
}
