export type LegalActCategory =
  | "constitution"
  | "modification"
  | "governance"
  | "capital"
  | "activity"
  | "termination";

export type LegalActStatus =
  | "draft"
  | "in_review"
  | "pending_documents"
  | "submitted"
  | "completed"
  | "cancelled";

export type LegalActWorkflowStep =
  | "demande"
  | "documents"
  | "redaction"
  | "validation"
  | "depot"
  | "cloture";

export const legalActWorkflowSteps: {
  id: LegalActWorkflowStep;
  label: string;
}[] = [
  { id: "demande", label: "Demande" },
  { id: "documents", label: "Documents" },
  { id: "redaction", label: "Rédaction" },
  { id: "validation", label: "Validation" },
  { id: "depot", label: "Dépôt" },
  { id: "cloture", label: "Clôture" },
];

export type LegalActType = {
  id: string;
  slug: string;
  label: string;
  labelFr: string;
  description: string;
  category: LegalActCategory;
  estimatedDays: number;
  requiredDocuments: string[];
  publicHref: string;
};

export type LegalActInstance = {
  id: string;
  typeId: string;
  dossierRef: string;
  clientName: string;
  status: LegalActStatus;
  currentStep: LegalActWorkflowStep;
  createdAt: string;
  updatedAt: string;
};

export type ActTemplate = {
  id: string;
  name: string;
  category: LegalActCategory;
  version: string;
  updatedAt: string;
  actTypeId: string;
};
