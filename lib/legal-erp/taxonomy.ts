/**
 * Taxonomie juridique CCME — codes, libellés, familles d'opérations.
 */

export const LEGAL_FORM_CODES = [
  "sarl",
  "sarl_au",
  "sas",
  "sa_ca",
  "sa_diretoire",
  "snc",
  "scs",
  "societe_civile",
  "filiale",
  "succursale",
  "autre",
] as const;

export type LegalFormCode = (typeof LEGAL_FORM_CODES)[number];

export const OPERATION_CODES = [
  "constitution",
  "modification",
  "dissolution",
  "liquidation",
  "cession_parts",
  "augmentation_capital",
  "reduction_capital",
  "transfert_siege",
  "changement_gerant",
  "changement_denomination",
  "extension_objet_social",
  "mise_a_jour_statuts",
  "pouvoirs_signature",
  "transformation_forme_juridique",
] as const;

export type OperationCode = (typeof OPERATION_CODES)[number];

export const DOCUMENT_TYPE_CODES = [
  "statuts",
  "demande_rc",
  "pouvoir_formalites",
  "contrat_bail",
  "domiciliation",
  "demande_administrative",
  "demande_adhesion",
  "autre",
] as const;

export type DocumentTypeCode = (typeof DOCUMENT_TYPE_CODES)[number];

export const legalFormLabels: Record<string, string> = {
  sarl: "SARL",
  sarl_au: "SARL AU",
  sas: "SAS",
  sa_ca: "SA — Conseil d'administration",
  sa_diretoire: "SA — Directoire",
  snc: "SNC",
  scs: "SCS",
  societe_civile: "Société civile",
  filiale: "Filiale",
  succursale: "Succursale",
  autre: "Autre",
};

export const operationLabels: Record<string, string> = {
  constitution: "Constitution",
  modification: "Modification",
  dissolution: "Dissolution",
  liquidation: "Liquidation",
  cession_parts: "Cession de parts",
  augmentation_capital: "Augmentation de capital",
  reduction_capital: "Réduction de capital",
  transfert_siege: "Transfert de siège",
  changement_gerant: "Changement de gérant",
  changement_denomination: "Changement de dénomination",
  extension_objet_social: "Extension d'objet social",
  mise_a_jour_statuts: "Mise à jour des statuts",
  pouvoirs_signature: "Pouvoirs de signature",
  transformation_forme_juridique: "Transformation de forme juridique",
};

export const documentTypeLabels: Record<string, string> = {
  statuts: "Statuts",
  demande_rc: "Demande RC",
  pouvoir_formalites: "Pouvoir / procuration",
  contrat_bail: "Contrat de bail",
  domiciliation: "Domiciliation",
  demande_administrative: "Demande administrative (DGI)",
  demande_adhesion: "Demande d'adhésion",
  autre: "Autre",
};

export const operationFamilies: Record<string, string> = {
  constitution: "constitution",
  modification: "modification",
  dissolution: "dissolution",
  liquidation: "dissolution",
  cession_parts: "modification",
  augmentation_capital: "modification",
  reduction_capital: "modification",
  transfert_siege: "modification",
  changement_gerant: "modification",
  changement_denomination: "modification",
  extension_objet_social: "modification",
  mise_a_jour_statuts: "modification",
  pouvoirs_signature: "modification",
  transformation_forme_juridique: "modification",
};

/** Sous-types connus par opération (fallback si table SQL vide). */
export const operationSubtypesByOperation: Record<string, { code: string; label: string }[]> = {
  transfert_siege: [
    { code: "same_city", label: "Même ville" },
    { code: "same_tribunal", label: "Même tribunal" },
    { code: "different_tribunal", label: "Autre tribunal" },
  ],
  augmentation_capital: [
    { code: "numeraire", label: "Apport en numéraire" },
    { code: "apport_nature", label: "Apport en nature" },
    { code: "incorporation_reserves", label: "Incorporation de réserves" },
    { code: "compensation_creances", label: "Compensation de créances" },
  ],
  cession_parts: [
    { code: "cession_simple", label: "Cession simple" },
    { code: "donation_parts", label: "Donation de parts" },
    { code: "cession_avec_agrement", label: "Cession avec agrément" },
    { code: "cession_entre_associes", label: "Entre associés" },
    { code: "cession_a_tiers", label: "Cession à un tiers" },
  ],
  dissolution: [
    { code: "dissolution_anticipee", label: "Dissolution anticipée" },
    { code: "dissolution_et_liquidation", label: "Dissolution et liquidation" },
  ],
  liquidation: [{ code: "liquidation_cloture", label: "Clôture de liquidation" }],
};

export function getDocumentTypeLabel(code: string): string {
  return documentTypeLabels[code] ?? code;
}

export function getOperationLabel(code: string): string {
  return operationLabels[code] ?? code;
}

export function getLegalFormLabel(code: string): string {
  return legalFormLabels[code] ?? code;
}
