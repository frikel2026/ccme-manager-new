export type LegalFormSlug =
  | "sarl"
  | "sarl-au"
  | "sas"
  | "sa"
  | "snc"
  | "scs"
  | "societe-civile"
  | "filiale"
  | "succursale"
  | "autre";

export type WorkflowStepKey =
  | "demande"
  | "societe"
  | "associes"
  | "capital"
  | "documents"
  | "redaction"
  | "depot"
  | "cloture";

export type GovernanceMode = "conseil-administration" | "directoire-surveillance";

export type DocumentFileMeta = {
  documentName: string;
  fileName: string;
  fileSize: number;
  selected: boolean;
};

export type IdentityType = "CIN" | "Passeport" | "Carte de séjour";

export type ManagerSelectionMode = "" | "among_associates" | "external";

export type AssociateEntry = {
  id: string;
  firstName: string;
  lastName: string;
  identityType: IdentityType | "";
  identityNumber: string;
  identityExpirationDate: string;
  address: string;
  phone: string;
  email: string;
  role: string;
  isManager: boolean;
  partnerType?: string;
  apport: string;
  natureApport: string;
  units: string;
  nominalValue: string;
  percentage: string;
  montantLibere: string;
};

export type ManagementEntry = {
  id: string;
  firstName: string;
  lastName: string;
  identityType: IdentityType | "";
  identityNumber: string;
  identityExpirationDate: string;
  address: string;
  phone: string;
  email: string;
  role: string;
  isExternalManager: boolean;
  linkedAssociateId?: string;
};

export type CreationFormState = {
  legalForm: LegalFormSlug | "";
  denomination: string;
  activite: string;
  siege: string;
  capital: string;
  objetCivil: string;
  autreFormeDescription: string;
  autreProjetDescription: string;
  governanceMode: GovernanceMode | "";
  parentCompanyName: string;
  parentCountry: string;
  parentRegistration: string;
  parentLegalRep: string;
  parentOwnership: string;
  parentHeadOffice: string;
  subsidiaryMoroccanForm: LegalFormSlug | "";
  branchName: string;
  branchAddress: string;
  branchActivity: string;
  branchManager: string;
  associates: AssociateEntry[];
  management: ManagementEntry[];
  managerSelectionMode: ManagerSelectionMode;
  selectedManagerAssociateId: string;
  documentsAvailable: Record<string, boolean>;
  contactName: string;
  telephone: string;
  email: string;
  message: string;
  confirmed: boolean;
};

export type DocumentDefinition = {
  id: string;
  name: string;
  description: string;
};

export type WorkflowStepDefinition = {
  key: WorkflowStepKey;
  label: string;
  hint: string;
};

export type LegalFormLabels = {
  associates: string;
  associateSingular: string;
  manager: string;
  capitalUnit: string;
  associatesStepTitle: string;
  capitalStepTitle: string;
};

export type LegalFormFeatures = {
  showCapitalStep: boolean;
  showCapitalTable: boolean;
  showParentCompany: boolean;
  showBranchInfo: boolean;
  showSubsidiaryFormPicker: boolean;
  showGovernanceMode: boolean;
  showAutreFields: boolean;
  showObjetCivil: boolean;
  singleAssociateOnly: boolean;
  autoCapital100Percent: boolean;
  useActions: boolean;
  associateRoles: string[];
  managementRoles: string[];
  partnerTypes: string[];
};

export type LegalFormConfig = {
  slug: LegalFormSlug;
  label: string;
  description: string;
  minAssociates: number;
  maxAssociates?: number;
  capitalRulesDescription: string;
  managementRules: string;
  warnings: string[];
  labels: LegalFormLabels;
  features: LegalFormFeatures;
  documents: DocumentDefinition[];
  workflowSteps: WorkflowStepDefinition[];
};

export type CompanyCreationRequest = {
  id: string;
  dossierRef: string;
  createdAt: string;
  status: "Nouvelle demande";
  legalForm: LegalFormSlug;
  companyInformation: {
    denomination: string;
    activite: string;
    siege: string;
    capital: string;
    objetCivil?: string;
    autreFormeDescription?: string;
    autreProjetDescription?: string;
    governanceMode?: GovernanceMode;
    parentCompany?: {
      name: string;
      country: string;
      registration: string;
      legalRepresentative: string;
      ownershipPercentage?: string;
      headOffice?: string;
    };
    subsidiaryMoroccanForm?: LegalFormSlug;
    branch?: {
      name: string;
      address: string;
      activity: string;
      manager: string;
    };
  };
  associates: AssociateEntry[];
  management: ManagementEntry[];
  capitalDistribution: AssociateEntry[];
  documentsMetadata: {
    id: string;
    documentName: string;
    available: boolean;
    file?: DocumentFileMeta;
  }[];
  contact: {
    name: string;
    telephone: string;
    email: string;
    message: string;
    confirmed: boolean;
  };
  documentVariables?: Record<string, string>;
};

export const WORKFLOW_STEP_ORDER: WorkflowStepKey[] = [
  "demande",
  "societe",
  "associes",
  "capital",
  "documents",
  "redaction",
  "depot",
  "cloture",
];

export function createEmptyAssociate(): AssociateEntry {
  return {
    id: crypto.randomUUID(),
    firstName: "",
    lastName: "",
    identityType: "",
    identityNumber: "",
    identityExpirationDate: "",
    address: "",
    phone: "",
    email: "",
    role: "",
    isManager: false,
    apport: "",
    natureApport: "Numéraire",
    units: "",
    nominalValue: "",
    percentage: "",
    montantLibere: "",
  };
}

export function createEmptyExternalManager(): ManagementEntry {
  return {
    id: crypto.randomUUID(),
    firstName: "",
    lastName: "",
    identityType: "",
    identityNumber: "",
    identityExpirationDate: "",
    address: "",
    phone: "",
    email: "",
    role: "",
    isExternalManager: true,
  };
}

export const initialCreationFormState: CreationFormState = {
  legalForm: "",
  denomination: "",
  activite: "",
  siege: "",
  capital: "",
  objetCivil: "",
  autreFormeDescription: "",
  autreProjetDescription: "",
  governanceMode: "",
  parentCompanyName: "",
  parentCountry: "",
  parentRegistration: "",
  parentLegalRep: "",
  parentOwnership: "",
  parentHeadOffice: "",
  subsidiaryMoroccanForm: "",
  branchName: "",
  branchAddress: "",
  branchActivity: "",
  branchManager: "",
  associates: [createEmptyAssociate()],
  management: [],
  managerSelectionMode: "",
  selectedManagerAssociateId: "",
  documentsAvailable: {},
  contactName: "",
  telephone: "",
  email: "",
  message: "",
  confirmed: false,
};
