/**
 * Catalogue des modifications d'entreprise — relie le slug URL au code opération ERP.
 */

import type { OperationCode } from "@/lib/legal-erp/taxonomy";

export type ModificationSlug =
  | "changement-activite"
  | "transfert-siege"
  | "changement-gerant"
  | "changement-denomination"
  | "cession-parts"
  | "augmentation-capital"
  | "reduction-capital"
  | "dissolution"
  | "liquidation"
  | "mise-a-jour-statuts"
  | "pouvoirs-signataire"
  | "transformation-forme-juridique";

export type ModificationSubtype = {
  code: string;
  label: string;
};

export type ModificationDefinition = {
  slug: ModificationSlug;
  label: string;
  operationCode: OperationCode;
  subtypes: ModificationSubtype[];
  /** Documents typiques attendus côté client. */
  requiredDocuments: { code: string; label: string; isRequired: boolean }[];
};

export const MODIFICATION_DEFINITIONS: ModificationDefinition[] = [
  {
    slug: "changement-activite",
    label: "Changement d'activité",
    operationCode: "extension_objet_social",
    subtypes: [
      { code: "extension_objet_social", label: "Extension d'objet social" },
      { code: "suppression_activite", label: "Suppression d'activité" },
      {
        code: "changement_activite_principale",
        label: "Changement d'activité principale",
      },
    ],
    requiredDocuments: [
      { code: "pv_age", label: "PV d'assemblée générale extraordinaire", isRequired: true },
      { code: "statuts_mis_a_jour", label: "Statuts mis à jour", isRequired: true },
      { code: "declaration_fiscale", label: "Déclaration fiscale", isRequired: false },
    ],
  },
  {
    slug: "transfert-siege",
    label: "Transfert de siège social",
    operationCode: "transfert_siege",
    subtypes: [
      { code: "same_city", label: "Même ville" },
      { code: "same_tribunal", label: "Même tribunal" },
      { code: "different_tribunal", label: "Autre tribunal" },
    ],
    requiredDocuments: [
      { code: "pv_age", label: "PV de décision (AGE)", isRequired: true },
      {
        code: "justificatif_siege",
        label: "Justificatif du nouveau siège (bail/domiciliation)",
        isRequired: true,
      },
      { code: "statuts_mis_a_jour", label: "Statuts mis à jour", isRequired: true },
    ],
  },
  {
    slug: "changement-gerant",
    label: "Changement de gérant",
    operationCode: "changement_gerant",
    subtypes: [
      { code: "nomination_gerant", label: "Nomination de gérant" },
      { code: "demission_gerant", label: "Démission" },
      { code: "revocation_gerant", label: "Révocation" },
      { code: "changement_gerant_unique", label: "Changement gérant unique" },
    ],
    requiredDocuments: [
      { code: "pv_decision", label: "PV de décision", isRequired: true },
      { code: "cin_nouveau_gerant", label: "CIN du nouveau gérant", isRequired: true },
      {
        code: "declaration_honneur",
        label: "Déclaration sur l'honneur",
        isRequired: true,
      },
    ],
  },
  {
    slug: "changement-denomination",
    label: "Changement de dénomination",
    operationCode: "changement_denomination",
    subtypes: [],
    requiredDocuments: [
      { code: "certificat_negatif", label: "Certificat négatif OMPIC", isRequired: true },
      { code: "pv_age", label: "PV d'AGE", isRequired: true },
      { code: "statuts_mis_a_jour", label: "Statuts mis à jour", isRequired: true },
    ],
  },
  {
    slug: "cession-parts",
    label: "Cession de parts sociales",
    operationCode: "cession_parts",
    subtypes: [
      { code: "cession_simple", label: "Cession simple" },
      { code: "donation_parts", label: "Donation de parts" },
      { code: "cession_entre_associes", label: "Entre associés" },
      { code: "cession_a_tiers", label: "À un tiers" },
      { code: "cession_avec_agrement", label: "Avec agrément" },
    ],
    requiredDocuments: [
      { code: "acte_cession", label: "Acte de cession", isRequired: true },
      { code: "pv_agrement", label: "PV d'agrément des associés", isRequired: false },
      {
        code: "cin_cedant_cessionnaire",
        label: "CIN du cédant et du cessionnaire",
        isRequired: true,
      },
    ],
  },
  {
    slug: "augmentation-capital",
    label: "Augmentation de capital",
    operationCode: "augmentation_capital",
    subtypes: [
      { code: "numeraire", label: "Apport en numéraire" },
      { code: "apport_nature", label: "Apport en nature" },
      { code: "incorporation_reserves", label: "Incorporation de réserves" },
      { code: "compensation_creances", label: "Compensation de créances" },
    ],
    requiredDocuments: [
      { code: "pv_age", label: "PV d'AGE", isRequired: true },
      {
        code: "rapport_commissaire",
        label: "Rapport du commissaire aux apports",
        isRequired: false,
      },
      { code: "statuts_mis_a_jour", label: "Statuts mis à jour", isRequired: true },
    ],
  },
  {
    slug: "reduction-capital",
    label: "Réduction de capital",
    operationCode: "reduction_capital",
    subtypes: [],
    requiredDocuments: [
      { code: "pv_age", label: "PV d'AGE", isRequired: true },
      {
        code: "rapport_commissaire",
        label: "Rapport du commissaire aux comptes",
        isRequired: true,
      },
      { code: "statuts_mis_a_jour", label: "Statuts mis à jour", isRequired: true },
    ],
  },
  {
    slug: "dissolution",
    label: "Dissolution",
    operationCode: "dissolution",
    subtypes: [
      { code: "dissolution_anticipee", label: "Dissolution anticipée" },
      { code: "dissolution_et_liquidation", label: "Dissolution et liquidation" },
    ],
    requiredDocuments: [
      { code: "pv_dissolution", label: "PV de dissolution", isRequired: true },
      { code: "bilan_dissolution", label: "Bilan de dissolution", isRequired: true },
      { code: "publication_legale", label: "Publication légale", isRequired: true },
    ],
  },
  {
    slug: "liquidation",
    label: "Liquidation",
    operationCode: "liquidation",
    subtypes: [{ code: "cloture_liquidation", label: "Clôture de liquidation" }],
    requiredDocuments: [
      {
        code: "nomination_liquidateur",
        label: "Acte de nomination du liquidateur",
        isRequired: true,
      },
      { code: "inventaire_actifs", label: "Inventaire des actifs", isRequired: true },
      { code: "comptes_liquidation", label: "Comptes de liquidation", isRequired: true },
    ],
  },
  {
    slug: "mise-a-jour-statuts",
    label: "Mise à jour des statuts",
    operationCode: "mise_a_jour_statuts",
    subtypes: [],
    requiredDocuments: [
      { code: "pv_age", label: "PV d'AGE", isRequired: true },
      { code: "statuts_consolides", label: "Statuts consolidés", isRequired: true },
    ],
  },
  {
    slug: "pouvoirs-signataire",
    label: "Pouvoirs / signataire autorisé",
    operationCode: "pouvoirs_signature",
    subtypes: [],
    requiredDocuments: [
      { code: "pv_designation", label: "PV de désignation", isRequired: true },
      { code: "procuration_speciale", label: "Procuration spéciale", isRequired: true },
      {
        code: "specimen_signature",
        label: "Spécimen de signature",
        isRequired: false,
      },
    ],
  },
  {
    slug: "transformation-forme-juridique",
    label: "Transformation de forme juridique",
    operationCode: "transformation_forme_juridique",
    subtypes: [],
    requiredDocuments: [
      {
        code: "rapport_transformation",
        label: "Rapport sur la transformation",
        isRequired: true,
      },
      { code: "pv_age", label: "PV d'AGE", isRequired: true },
      { code: "nouveaux_statuts", label: "Nouveaux statuts", isRequired: true },
    ],
  },
];

export function getModificationBySlug(
  slug: string
): ModificationDefinition | undefined {
  return MODIFICATION_DEFINITIONS.find((m) => m.slug === slug);
}

export function getModificationByOperationCode(
  operationCode: string
): ModificationDefinition | undefined {
  return MODIFICATION_DEFINITIONS.find((m) => m.operationCode === operationCode);
}

export type ModificationWorkflowStep =
  | "demande"
  | "documents"
  | "redaction"
  | "validation"
  | "depot"
  | "cloture";

export const MODIFICATION_WORKFLOW_STEPS: {
  key: ModificationWorkflowStep;
  label: string;
}[] = [
  { key: "demande", label: "Demande" },
  { key: "documents", label: "Documents" },
  { key: "redaction", label: "Rédaction" },
  { key: "validation", label: "Validation" },
  { key: "depot", label: "Dépôt" },
  { key: "cloture", label: "Clôture" },
];
