/**
 * Source de vérité pour le seed SQL — obligations_catalog (= obligation_catalogue_types).
 * periodicity mappe frequency (monthly|quarterly|annual|one_off).
 */
export type CatalogSeedRow = {
  code: string;
  label: string;
  category: string;
  subcategory_code: string;
  periodicity: string;
  due_day?: number | null;
  due_month?: number | null;
  default_priority?: string;
  filing_platform?: string;
  is_active?: boolean;
};

function r(
  code: string,
  label: string,
  category: string,
  sub: string,
  periodicity: string,
  due_day?: number | null,
  priority = "medium"
): CatalogSeedRow {
  return {
    code,
    label,
    category,
    subcategory_code: sub,
    periodicity,
    due_day: due_day ?? null,
    default_priority: priority,
    is_active: true,
  };
}

function o(
  code: string,
  label: string,
  category: string,
  sub: string,
  priority = "medium"
): CatalogSeedRow {
  return r(code, label, category, sub, "one_off", null, priority);
}

/** Catalogue complet Maroc — fiscal, social, juridique, change, admin, compta, autres */
export const CATALOG_SEED_ROWS: CatalogSeedRow[] = [
  // ── FISCAL ──
  r("tva_mensuelle", "TVA mensuelle", "fiscale", "tva", "monthly", 20, "high"),
  r("tva_trimestrielle", "TVA trimestrielle", "fiscale", "tva", "quarterly", 20, "high"),
  r("tva_annuelle", "TVA annuelle", "fiscale", "tva", "annual", 31),
  r("is_annuel", "IS", "fiscale", "is", "annual", 31, "high"),
  r("is_acompte", "Acomptes IS", "fiscale", "is", "quarterly", 31, "high"),
  r("cotisation_minimale", "Cotisation minimale", "fiscale", "is", "annual", 31),
  r("resultat_fiscal", "Déclaration résultat fiscal", "fiscale", "is", "annual", 31),
  r("liasse_fiscale", "Liasse fiscale", "fiscale", "is", "annual", 31),
  r("ir_professionnel", "IR professionnel", "fiscale", "ir", "annual", 31),
  r("ir_salarial", "IR salaires", "fiscale", "ir", "monthly", 30, "high"),
  r("ras_salaires", "RAS salaires", "fiscale", "ras", "monthly", 30),
  r("ras_remunerations_tiers", "RAS rémunérations allouées à des tiers", "fiscale", "ras", "monthly", 30),
  r("ras_tva", "RAS TVA", "fiscale", "ras", "monthly", 31),
  r("ras_ir_foncier", "RAS foncier", "fiscale", "ras", "monthly", 30),
  r("taxe_professionnelle", "Taxe professionnelle", "fiscale", "tp", "annual", 30),
  r("taxe_services_communaux", "Taxe de services communaux", "fiscale", "communales", "annual", 30),
  r("taxe_tnb", "Taxe sur les terrains non bâtis", "fiscale", "communales", "annual"),
  r("taxe_debits_boissons", "Taxe débits de boissons", "fiscale", "communales", "annual"),
  r("taxe_terrasses", "Taxe terrasse", "fiscale", "urbanisme", "annual"),
  r("taxe_enseignes", "Taxe panneaux publicitaires", "fiscale", "urbanisme", "annual"),
  o("droits_enregistrement", "Droits d'enregistrement", "fiscale", "autres_fiscales"),
  o("timbre", "Timbre", "fiscale", "autres_fiscales"),
  r("is_reliquat", "Reliquat d'impôt", "fiscale", "is", "annual", 31),
  r("decl_gasoil", "Déclaration gasoil", "fiscale", "autres_fiscales", "monthly"),
  o("reclamation_fiscale", "Réclamation fiscale", "fiscale", "autres_fiscales"),
  o("degrevement", "Demande de dégrèvement", "fiscale", "autres_fiscales"),
  o("remise_gracieuse", "Remise gracieuse", "fiscale", "autres_fiscales"),
  o("controle_fiscal", "Contrôle fiscal", "fiscale", "autres_fiscales"),
  r("etat_9421", "État 9421", "fiscale", "autres_fiscales", "annual", 28),

  // ── SOCIAL ──
  r("cnss_mensuelle", "CNSS déclaration mensuelle", "sociale", "cnss_paie", "monthly", 10, "high"),
  r("paiement_cnss", "CNSS paiement", "sociale", "cnss_paie", "monthly", 10, "high"),
  r("amo", "AMO", "sociale", "cnss_paie", "monthly", 10),
  r("cimr", "CIMR", "sociale", "cnss_paie", "monthly"),
  r("declarations_sociales", "Déclaration salariés", "sociale", "cnss_paie", "monthly"),
  o("affiliation_cnss", "Affiliation CNSS", "sociale", "contrats_rh"),
  o("immatriculation_salaries", "Immatriculation salariés", "sociale", "contrats_rh"),
  o("decl_embauche", "Déclaration embauche", "sociale", "contrats_rh"),
  o("decl_depart", "Déclaration sortie", "sociale", "contrats_rh"),
  r("bulletins_paie", "Bulletins de paie", "sociale", "cnss_paie", "monthly"),
  r("livre_paie", "Livre de paie", "sociale", "cnss_paie", "monthly"),
  r("etat_9421_social", "État 9421", "sociale", "cnss_paie", "annual", 28),
  o("attestation_cnss", "Attestation CNSS", "sociale", "contrats_rh"),
  o("reclamation_cnss", "Réclamation CNSS", "sociale", "contrats_rh"),
  o("accident_travail", "Accident de travail", "sociale", "cnss_paie"),
  r("anapec_suivi", "ANAPEC", "sociale", "cnss_paie", "monthly"),

  // ── JURIDIQUE ──
  o("constitution_societe", "Constitution société", "juridique", "ago_annuel"),
  r("approbation_comptes", "Approbation des comptes", "juridique", "ago_annuel", "annual"),
  o("pv_ago", "PV AGO", "juridique", "ago_annuel"),
  o("pv_age", "PV AGE", "juridique", "ago_annuel"),
  r("depot_etats_synthese", "Dépôt légal", "juridique", "ago_annuel", "annual"),
  o("registre_commerce", "Registre de commerce", "juridique", "registres"),
  o("certificat_negatif", "Certificat négatif", "juridique", "registres"),
  o("publication_jal", "Publication journal annonces légales", "juridique", "ago_annuel"),
  o("publication_bo", "Publication bulletin officiel", "juridique", "ago_annuel"),
  o("maj_statuts", "Mise à jour statuts", "juridique", "registres"),
  o("procuration", "Procuration", "juridique", "registres"),
  o("bail_commercial", "Contrat de bail", "juridique", "registres"),
  o("domiciliation", "Domiciliation", "juridique", "registres"),
  o("formalites_tribunal_commerce", "Formalités tribunal de commerce", "juridique", "registres"),
  o("formalites_cri", "Formalités CRI", "juridique", "registres"),
  o("formalites_ompic", "Formalités OMPIC", "juridique", "registres"),

  // ── OFFICE DES CHANGES ──
  r("decl_office_changes", "Déclaration Office des Changes", "office_changes", "devises", "monthly"),
  o("dossier_importation", "Dossier importation", "office_changes", "import_export"),
  o("dossier_exportation", "Dossier exportation", "office_changes", "import_export"),
  o("reglement_international", "Règlement international", "office_changes", "devises"),
  r("suivi_comptes_devises", "Compte en devises", "office_changes", "devises", "monthly"),
  o("compte_convertible", "Compte convertible", "office_changes", "devises"),
  o("prestations_services_etranger", "Prestations de services à l'étranger", "office_changes", "devises"),
  o("justificatifs_bancaires_oc", "Justificatifs bancaires", "office_changes", "devises"),
  o("conformite_change", "Conformité change", "office_changes", "devises"),
  o("reclamation_office_changes", "Réclamation Office des Changes", "office_changes", "devises"),

  // ── ADMINISTRATIF ──
  o("attestation_fiscale", "Attestation fiscale", "administrative", "attestations"),
  o("attestation_regularite_fiscale", "Attestation de régularité fiscale", "administrative", "attestations"),
  o("attestation_cnss_admin", "Attestation CNSS", "administrative", "attestations"),
  o("inscription_tp", "Inscription taxe professionnelle", "administrative", "identifiants"),
  o("radiation_tp", "Radiation taxe professionnelle", "administrative", "identifiants"),
  o("maj_ice", "Mise à jour ICE", "administrative", "identifiants"),
  o("maj_if", "Mise à jour IF", "administrative", "identifiants"),
  o("maj_rc", "Mise à jour RC", "administrative", "identifiants"),
  o("courrier_administration", "Courrier administration", "administrative", "divers_admin"),
  o("depot_dossier_admin", "Dépôt dossier administratif", "administrative", "divers_admin"),
  o("suivi_reponse_admin", "Suivi réponse administration", "administrative", "divers_admin"),
  o("autorisation_admin", "Autorisation", "administrative", "divers_admin"),
  o("licence_admin", "Licence", "administrative", "divers_admin"),
  o("caution_bancaire", "Caution bancaire", "administrative", "divers_admin"),
  o("dossier_appel_offres", "Dossier appel d'offres", "administrative", "divers_admin"),

  // ── COMPTABILITÉ ──
  r("tenue_comptable_mensuelle", "Tenue comptable", "comptable", "tenue", "monthly", null, "high"),
  r("supervision_comptable", "Supervision comptable", "comptable", "tenue", "monthly"),
  o("revision_comptable", "Révision comptable", "comptable", "cloture"),
  r("situation_periodique", "Situation comptable", "comptable", "tenue", "quarterly"),
  r("bilan_annuel", "Bilan", "comptable", "etats_financiers", "annual"),
  r("reporting_client", "Reporting client", "comptable", "etats_financiers", "monthly"),
  o("collecte_documents", "Collecte documents", "comptable", "tenue"),
  o("ged_documents", "GED documents", "comptable", "tenue"),
  o("preparation_dossier_client", "Préparation dossier client", "comptable", "tenue"),

  // ── AUTRES (cabinet) ──
  o("conseil_fiscal", "Conseil fiscal", "cabinet", "conseil"),
  o("conseil_juridique", "Conseil juridique", "cabinet", "conseil"),
  o("conseil_social", "Conseil social", "cabinet", "conseil"),
  o("audit_cabinet", "Audit", "cabinet", "conseil"),
  o("formation_cabinet", "Formation", "cabinet", "conseil"),
  r("facturation_client", "Facturation client", "cabinet", "missions_cabinet", "monthly", 5),
  o("recouvrement_honoraires", "Recouvrement honoraires", "cabinet", "missions_cabinet"),
  o("relance_client", "Relance client", "cabinet", "missions_cabinet"),
];

export const CATEGORY_SEED = [
  { code: "fiscale", label: "Fiscal", label_fr: "Obligations fiscales", sort_order: 1 },
  { code: "sociale", label: "Social", label_fr: "Obligations sociales", sort_order: 2 },
  { code: "juridique", label: "Legal", label_fr: "Obligations juridiques", sort_order: 3 },
  { code: "office_changes", label: "Office des Changes", label_fr: "Office des Changes", sort_order: 4 },
  { code: "administrative", label: "Administrative", label_fr: "Formalités administratives", sort_order: 5 },
  { code: "comptable", label: "Comptabilité", label_fr: "Comptabilité", sort_order: 6 },
  { code: "cabinet", label: "Autres", label_fr: "Autres missions du cabinet", sort_order: 7 },
  { code: "locale", label: "Local", label_fr: "Taxes locales", sort_order: 8 },
] as const;

export const SUBCATEGORY_SEED = [
  { code: "tva", category_code: "fiscale", label: "TVA", sort_order: 1 },
  { code: "is", category_code: "fiscale", label: "IS", sort_order: 2 },
  { code: "ir", category_code: "fiscale", label: "IR", sort_order: 3 },
  { code: "ras", category_code: "fiscale", label: "RAS", sort_order: 4 },
  { code: "autres_fiscales", category_code: "fiscale", label: "Autres fiscales", sort_order: 5 },
  { code: "tp", category_code: "fiscale", label: "Taxe professionnelle", sort_order: 6 },
  { code: "communales", category_code: "fiscale", label: "Taxes communales", sort_order: 7 },
  { code: "urbanisme", category_code: "fiscale", label: "Urbanisme & publicité", sort_order: 8 },
  { code: "cnss_paie", category_code: "sociale", label: "CNSS & paie", sort_order: 1 },
  { code: "contrats_rh", category_code: "sociale", label: "Contrats & attestations", sort_order: 2 },
  { code: "ago_annuel", category_code: "juridique", label: "AGO & comptes", sort_order: 1 },
  { code: "registres", category_code: "juridique", label: "Registres", sort_order: 2 },
  { code: "import_export", category_code: "office_changes", label: "Import / Export", sort_order: 1 },
  { code: "devises", category_code: "office_changes", label: "Devises", sort_order: 2 },
  { code: "attestations", category_code: "administrative", label: "Attestations", sort_order: 1 },
  { code: "identifiants", category_code: "administrative", label: "Identifiants", sort_order: 2 },
  { code: "divers_admin", category_code: "administrative", label: "Demandes diverses", sort_order: 3 },
  { code: "tenue", category_code: "comptable", label: "Tenue", sort_order: 1 },
  { code: "etats_financiers", category_code: "comptable", label: "États financiers", sort_order: 2 },
  { code: "cloture", category_code: "comptable", label: "Clôture", sort_order: 3 },
  { code: "missions_cabinet", category_code: "cabinet", label: "Missions cabinet", sort_order: 1 },
  { code: "conseil", category_code: "cabinet", label: "Conseil", sort_order: 2 },
  { code: "ged", category_code: "cabinet", label: "GED", sort_order: 3 },
] as const;
