/** Taxonomie documentaire — ERP juridique CCME (métadonnées mock). */

export type OperationType = "constitution" | "modification" | "governance" | "termination";

export type DocumentType =
  | "statuts"
  | "demande_rc"
  | "pouvoir_formalites"
  | "justificatif_siege_social"
  | "demande_administrative"
  | "demande_adhesion"
  | "autre";

export type DocumentSubType = "contrat_bail_commercial";

export type RequirementStatus =
  | "Obligatoire"
  | "Recommandé"
  | "Conditionnel"
  | "À vérifier";

export type TemplateStatus = "active" | "to_review" | "archived";

export type LegalFormErp =
  | "SARL"
  | "SARL_AU"
  | "SAS"
  | "SA"
  | "FILIALE"
  | "SUCCURSALE";

export const operationTypeLabels: Record<OperationType, string> = {
  constitution: "Constitution",
  modification: "Modification",
  governance: "Gouvernance",
  termination: "Cessation",
};

export const documentTypeLabels: Record<DocumentType, string> = {
  statuts: "Statuts",
  demande_rc: "Demande RC",
  pouvoir_formalites: "Pouvoir formalités",
  justificatif_siege_social: "Justificatif siège social",
  demande_administrative: "Demande administrative",
  demande_adhesion: "Demande d'adhésion",
  autre: "Autre",
};

export const legalFormLabels: Record<LegalFormErp, string> = {
  SARL: "SARL",
  SARL_AU: "SARL AU",
  SAS: "SAS",
  SA: "SA",
  FILIALE: "Filiale",
  SUCCURSALE: "Succursale",
};

export function formatLegalForms(forms: LegalFormErp[]): string {
  return forms.map((f) => legalFormLabels[f]).join(", ");
}

export function requirementStatusVariant(
  status: RequirementStatus
): "success" | "warning" | "info" | "neutral" | "danger" {
  switch (status) {
    case "Obligatoire":
      return "danger";
    case "Recommandé":
      return "info";
    case "Conditionnel":
      return "warning";
    case "À vérifier":
      return "neutral";
    default:
      return "neutral";
  }
}

export function templateStatusVariant(
  status: TemplateStatus
): "success" | "warning" | "neutral" {
  switch (status) {
    case "active":
      return "success";
    case "to_review":
      return "warning";
    case "archived":
      return "neutral";
    default:
      return "neutral";
  }
}

export function templateStatusLabel(status: TemplateStatus): string {
  switch (status) {
    case "active":
      return "Actif";
    case "to_review":
      return "À revoir";
    case "archived":
      return "Archivé";
    default:
      return status;
  }
}
