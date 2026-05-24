import type {
  DocumentSubType,
  DocumentType,
  LegalFormErp,
  OperationType,
  RequirementStatus,
  TemplateStatus,
} from "./documents";

export type LegalErpTemplate = {
  id: string;
  fileName: string;
  fileExtension: "doc" | "docx";
  title: string;
  operationType: OperationType;
  documentType: DocumentType;
  subType?: DocumentSubType;
  requirementStatus: RequirementStatus;
  legalForms: LegalFormErp[];
  status: TemplateStatus;
  note?: string;
  condition?: string;
  updatedAt: string;
};

export const legalErpTemplates: LegalErpTemplate[] = [
  {
    id: "tpl-statuts",
    fileName: "STATUTS.doc",
    fileExtension: "doc",
    title: "Statuts de constitution",
    operationType: "constitution",
    documentType: "statuts",
    requirementStatus: "Obligatoire",
    legalForms: ["SARL", "SARL_AU"],
    status: "active",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-rc",
    fileName: "RC.doc",
    fileExtension: "doc",
    title: "Demande d'immatriculation au registre de commerce",
    operationType: "constitution",
    documentType: "demande_rc",
    requirementStatus: "Obligatoire",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    status: "active",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-procuration",
    fileName: "Procuration spéciale.docx",
    fileExtension: "docx",
    title: "Procuration spéciale pour formalités",
    operationType: "constitution",
    documentType: "pouvoir_formalites",
    requirementStatus: "Recommandé",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    status: "active",
    note: "Obligatoire si CCME réalise les formalités pour le compte du client.",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-bail-commercial",
    fileName: "Contrat de bail commercial fathia.docx",
    fileExtension: "docx",
    title: "Contrat de bail commercial",
    operationType: "constitution",
    documentType: "justificatif_siege_social",
    subType: "contrat_bail_commercial",
    requirementStatus: "Conditionnel",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    status: "active",
    condition:
      "Requis uniquement si le siège social est justifié par un bail commercial.",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-demande",
    fileName: "demande.docx",
    fileExtension: "docx",
    title: "Demande administrative",
    operationType: "constitution",
    documentType: "demande_administrative",
    requirementStatus: "Conditionnel",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA", "FILIALE", "SUCCURSALE"],
    status: "active",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-adhesion",
    fileName: "DEMANDE D\u2019ADHESION.docx",
    fileExtension: "docx",
    title: "Demande d'adhésion",
    operationType: "constitution",
    documentType: "demande_adhesion",
    requirementStatus: "Conditionnel",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    status: "to_review",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-aac-50b",
    fileName: "aac_50b_16.docx",
    fileExtension: "docx",
    title: "Document administratif à identifier",
    operationType: "constitution",
    documentType: "autre",
    requirementStatus: "À vérifier",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    status: "to_review",
    note: "Modèle AAC 50b — classification à confirmer par le cabinet.",
    updatedAt: "2026-05-01",
  },
  {
    id: "tpl-adm-50b",
    fileName: "adm_50b_16.docx",
    fileExtension: "docx",
    title: "Document administratif à identifier",
    operationType: "constitution",
    documentType: "autre",
    requirementStatus: "À vérifier",
    legalForms: ["SARL", "SARL_AU", "SAS", "SA"],
    status: "to_review",
    note: "Modèle ADM 50b — classification à confirmer par le cabinet.",
    updatedAt: "2026-05-01",
  },
];

export function getTemplateById(id: string): LegalErpTemplate | undefined {
  return legalErpTemplates.find((t) => t.id === id);
}
