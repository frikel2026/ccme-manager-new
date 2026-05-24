import type {
  DocumentDefinition,
  LegalFormConfig,
  LegalFormSlug,
  WorkflowStepDefinition,
} from "./types";

const baseWorkflowSteps = (
  associatesLabel: string,
  capitalLabel: string
): WorkflowStepDefinition[] => [
  {
    key: "demande",
    label: "Demande",
    hint: "Choix de la forme juridique et qualification du projet.",
  },
  {
    key: "societe",
    label: "Informations société",
    hint: "Dénomination, activité, siège et paramètres essentiels.",
  },
  {
    key: "associes",
    label: associatesLabel,
    hint: "Structure des associés, actionnaires ou représentants.",
  },
  {
    key: "capital",
    label: capitalLabel,
    hint: "Répartition des apports et des parts ou actions.",
  },
  {
    key: "documents",
    label: "Documents",
    hint: "Checklist documentaire et sélection locale des fichiers.",
  },
  {
    key: "redaction",
    label: "Rédaction des actes",
    hint: "Préparation des statuts et actes constitutifs par CCME.",
  },
  {
    key: "depot",
    label: "Dépôt et immatriculation",
    hint: "Formalités OMPIC, RC et déclarations initiales.",
  },
  {
    key: "cloture",
    label: "Clôture du dossier",
    hint: "Validation finale et enregistrement de la demande.",
  },
];

const commonDocuments: DocumentDefinition[] = [
  {
    id: "cin",
    name: "CIN / passeport",
    description: "Pièce d'identité des associés, actionnaires ou représentants.",
  },
  {
    id: "certificat-negatif",
    name: "Certificat négatif",
    description: "Attestation de réservation de dénomination (OMPIC).",
  },
  {
    id: "siege",
    name: "Justificatif du siège social",
    description: "Bail, titre de propriété ou domiciliation au Maroc.",
  },
  {
    id: "associes-info",
    name: "Informations des associés / actionnaires",
    description: "Coordonnées et identité de chaque intervenant.",
  },
  {
    id: "capital",
    name: "Fiche de répartition du capital",
    description: "Ventilation des parts sociales ou des actions.",
  },
  {
    id: "activite",
    name: "Projet d'activité",
    description: "Description de l'activité envisagée au Maroc.",
  },
];

const filialeExtraDocs: DocumentDefinition[] = [
  {
    id: "parent-docs",
    name: "Documents de la société mère",
    description: "Statuts et pièces justificatives de la société étrangère.",
  },
  {
    id: "rc-etranger",
    name: "Registre de commerce étranger",
    description: "Extrait ou équivalent du registre du pays d'origine.",
  },
  {
    id: "decision-filiale",
    name: "Décision de création de filiale",
    description: "Décision des organes compétents de la société mère.",
  },
  {
    id: "pouvoir",
    name: "Pouvoir du représentant",
    description: "Mandat pour les formalités au Maroc.",
  },
  {
    id: "traduction",
    name: "Traduction légalisée",
    description: "Si les pièces originales ne sont pas en français ou en arabe.",
  },
];

const succursaleExtraDocs: DocumentDefinition[] = [
  {
    id: "statuts-mere",
    name: "Statuts de la société mère",
    description: "Statuts ou acte constitutif de la société étrangère.",
  },
  {
    id: "rc-mere",
    name: "Registre de commerce de la société mère",
    description: "Extrait récent du registre du pays d'origine.",
  },
  {
    id: "decision-succursale",
    name: "Décision d'ouverture de succursale au Maroc",
    description: "Décision autorisant l'implantation au Maroc.",
  },
  {
    id: "pouvoir-succursale",
    name: "Pouvoir du représentant de la succursale",
    description: "Mandat pour le représentant au Maroc.",
  },
  {
    id: "traduction-succursale",
    name: "Traduction légalisée",
    description: "Pour les pièces étrangères non bilingues.",
  },
];

export const legalFormConfigs: Record<LegalFormSlug, LegalFormConfig> = {
  sarl: {
    slug: "sarl",
    label: "SARL",
    description:
      "Société à responsabilité limitée — associés, parts sociales et gérance adaptée au droit marocain.",
    minAssociates: 1,
    maxAssociates: 50,
    capitalRulesDescription:
      "Capital social librement fixé entre associés, réparti en parts sociales de même valeur nominale.",
    managementRules:
      "Un ou plusieurs gérants, associés ou non. La cogérance est possible selon les statuts.",
    warnings: [],
    labels: {
      associates: "Associés",
      associateSingular: "Associé",
      manager: "Gérant",
      capitalUnit: "parts sociales",
      associatesStepTitle: "Associés / gérance",
      capitalStepTitle: "Capital et apports",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: [
        "Associé uniquement",
        "Associé et gérant",
      ],
      managementRoles: ["Gérant associé", "Gérant non associé", "Cogérant"],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps("Associés / gérance", "Capital et apports"),
  },

  "sarl-au": {
    slug: "sarl-au",
    label: "SARL AU",
    description:
      "SARL à associé unique — un seul associé détient 100 % du capital.",
    minAssociates: 1,
    maxAssociates: 1,
    capitalRulesDescription:
      "L'associé unique détient l'intégralité du capital (100 %).",
    managementRules:
      "L'associé unique peut être gérant ou désigner un gérant non associé.",
    warnings: [],
    labels: {
      associates: "Associé unique",
      associateSingular: "Associé unique",
      manager: "Gérant",
      capitalUnit: "parts sociales",
      associatesStepTitle: "Associé unique / gérance",
      capitalStepTitle: "Capital (100 %)",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: true,
      autoCapital100Percent: true,
      useActions: false,
      associateRoles: ["Associé unique également gérant", "Associé unique"],
      managementRoles: ["Gérant non associé"],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps("Associé unique / gérance", "Capital (100 %)"),
  },

  sas: {
    slug: "sas",
    label: "SAS",
    description:
      "Société par actions simplifiée — associés, actions et présidence flexible.",
    minAssociates: 1,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Capital divisé en actions. Répartition libre entre les associés.",
    managementRules:
      "Un président obligatoire, associé ou non. Directeur général optionnel.",
    warnings: [],
    labels: {
      associates: "Associés",
      associateSingular: "Associé",
      manager: "Président",
      capitalUnit: "actions",
      associatesStepTitle: "Associés / présidence",
      capitalStepTitle: "Capital et actions",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: true,
      associateRoles: [
        "Associé uniquement",
        "Associé et président",
      ],
      managementRoles: [
        "Président associé",
        "Président non associé",
        "Directeur général",
      ],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps("Associés / présidence", "Capital et actions"),
  },

  sa: {
    slug: "sa",
    label: "SA",
    description:
      "Société anonyme — actionnaires, actions et gouvernance collégiale.",
    minAssociates: 5,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Capital minimum réglementaire selon l'activité. Répartition par actions.",
    managementRules:
      "Conseil d'administration ou directoire et conseil de surveillance selon le mode choisi.",
    warnings: [
      "La SA impose des règles de gouvernance strictes. CCME validera la structure proposée.",
    ],
    labels: {
      associates: "Actionnaires",
      associateSingular: "Actionnaire",
      manager: "Administrateur / directeur",
      capitalUnit: "actions",
      associatesStepTitle: "Actionnaires / gouvernance",
      capitalStepTitle: "Capital et actions",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: true,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: true,
      associateRoles: [
        "Actionnaire uniquement",
        "Actionnaire et administrateur",
      ],
      managementRoles: [
        "Président du conseil",
        "Administrateur",
        "Membre du directoire",
        "Membre du conseil de surveillance",
      ],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps(
      "Actionnaires / gouvernance",
      "Capital et actions"
    ),
  },

  snc: {
    slug: "snc",
    label: "SNC",
    description:
      "Société en nom collectif — associés avec responsabilité solidaire.",
    minAssociates: 2,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Apports entre associés. Responsabilité solidaire des associés.",
    managementRules:
      "Gestion par un ou plusieurs associés gérants ou un gérant désigné.",
    warnings: [
      "La SNC comporte des règles de responsabilité spécifiques. Une validation juridique CCME est requise.",
    ],
    labels: {
      associates: "Associés",
      associateSingular: "Associé",
      manager: "Gérant",
      capitalUnit: "parts sociales",
      associatesStepTitle: "Associés / gérance",
      capitalStepTitle: "Apports des associés",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: ["Associé", "Associé gérant"],
      managementRoles: ["Gérant associé", "Gérant non associé"],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps("Associés / gérance", "Apports des associés"),
  },

  scs: {
    slug: "scs",
    label: "SCS",
    description:
      "Société en commandite simple — commandités et commanditaires.",
    minAssociates: 2,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Répartition entre associés commandités et commanditaires.",
    managementRules:
      "La gestion incombe en principe aux associés commandités.",
    warnings: [
      "La SCS nécessite une structuration rigoureuse des rôles. CCME analysera chaque profil.",
    ],
    labels: {
      associates: "Associés",
      associateSingular: "Associé",
      manager: "Gérant commandité",
      capitalUnit: "parts sociales",
      associatesStepTitle: "Commandités / commanditaires",
      capitalStepTitle: "Capital et apports",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: ["Associé commandité", "Associé commanditaire"],
      managementRoles: ["Gérant commandité", "Représentant commandité"],
      partnerTypes: ["Associé commandité", "Associé commanditaire"],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps(
      "Commandités / commanditaires",
      "Capital et apports"
    ),
  },

  "societe-civile": {
    slug: "societe-civile",
    label: "Société civile",
    description:
      "Société civile — objet civil, associés et gestion adaptée.",
    minAssociates: 2,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Apports des associés. L'objet doit rester de nature civile.",
    managementRules:
      "Un gérant ou mandataire peut être désigné selon les statuts.",
    warnings: [
      "L'activité projetée doit rester compatible avec les règles des sociétés civiles.",
    ],
    labels: {
      associates: "Associés",
      associateSingular: "Associé",
      manager: "Gérant",
      capitalUnit: "parts sociales",
      associatesStepTitle: "Associés / gérance",
      capitalStepTitle: "Apports et répartition",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: true,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: ["Associé", "Associé gérant"],
      managementRoles: ["Gérant", "Mandataire"],
      partnerTypes: [],
    },
    documents: commonDocuments,
    workflowSteps: baseWorkflowSteps("Associés / gérance", "Apports et répartition"),
  },

  filiale: {
    slug: "filiale",
    label: "Filiale",
    description:
      "Filiale marocaine d'une société étrangère — structure locale liée à la société mère.",
    minAssociates: 1,
    maxAssociates: undefined,
    capitalRulesDescription:
      "Capital de la filiale marocaine selon la forme locale choisie (SARL, SARL AU, SA, SAS).",
    managementRules:
      "Gouvernance selon la forme marocaine retenue pour la filiale.",
    warnings: [
      "Les pièces de la société mère et la forme marocaine doivent être cohérentes.",
    ],
    labels: {
      associates: "Associés / actionnaires",
      associateSingular: "Intervenant",
      manager: "Représentant / gérant",
      capitalUnit: "parts ou actions",
      associatesStepTitle: "Structure de la filiale",
      capitalStepTitle: "Capital de la filiale",
    },
    features: {
      showCapitalStep: true,
      showCapitalTable: true,
      showParentCompany: true,
      showBranchInfo: false,
      showSubsidiaryFormPicker: true,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: ["Associé", "Actionnaire", "Représentant de la mère"],
      managementRoles: ["Gérant", "Président", "Représentant légal"],
      partnerTypes: [],
    },
    documents: [...commonDocuments, ...filialeExtraDocs],
    workflowSteps: baseWorkflowSteps(
      "Société mère / filiale",
      "Capital de la filiale"
    ),
  },

  succursale: {
    slug: "succursale",
    label: "Succursale",
    description:
      "Succursale au Maroc — établissement sans personnalité morale distincte.",
    minAssociates: 0,
    maxAssociates: 0,
    capitalRulesDescription:
      "Pas de répartition de capital au sens d'une société marocaine classique.",
    managementRules:
      "Représentant légal de la succursale au Maroc.",
    warnings: [
      "La succursale ne suit pas le schéma classique de capital social marocain.",
    ],
    labels: {
      associates: "Représentants",
      associateSingular: "Représentant",
      manager: "Représentant légal",
      capitalUnit: "—",
      associatesStepTitle: "Société mère / succursale",
      capitalStepTitle: "Informations complémentaires",
    },
    features: {
      showCapitalStep: false,
      showCapitalTable: false,
      showParentCompany: true,
      showBranchInfo: true,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: false,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: [],
      managementRoles: ["Représentant légal de la succursale"],
      partnerTypes: [],
    },
    documents: [
      ...commonDocuments.filter((d) => d.id !== "capital"),
      ...succursaleExtraDocs,
    ],
    workflowSteps: baseWorkflowSteps(
      "Société mère / succursale",
      "Informations complémentaires"
    ).filter((s) => s.key !== "capital"),
  },

  autre: {
    slug: "autre",
    label: "Autre forme juridique",
    description:
      "Projet spécifique — CCME analysera et proposera la structure adaptée.",
    minAssociates: 0,
    maxAssociates: undefined,
    capitalRulesDescription:
      "À définir après analyse juridique par le cabinet CCME.",
    managementRules:
      "À préciser selon la forme retenue après étude du dossier.",
    warnings: [
      "CCME examinera votre description et vous proposera la structure juridique appropriée.",
    ],
    labels: {
      associates: "Intervenants",
      associateSingular: "Intervenant",
      manager: "Dirigeant",
      capitalUnit: "—",
      associatesStepTitle: "Description du projet",
      capitalStepTitle: "Informations complémentaires",
    },
    features: {
      showCapitalStep: false,
      showCapitalTable: false,
      showParentCompany: false,
      showBranchInfo: false,
      showSubsidiaryFormPicker: false,
      showGovernanceMode: false,
      showAutreFields: true,
      showObjetCivil: false,
      singleAssociateOnly: false,
      autoCapital100Percent: false,
      useActions: false,
      associateRoles: [],
      managementRoles: [],
      partnerTypes: [],
    },
    documents: [
      {
        id: "description-projet",
        name: "Note descriptive du projet",
        description: "Présentation de l'activité et du contexte.",
      },
      {
        id: "cin",
        name: "CIN / passeport",
        description: "Pièce d'identité du demandeur ou des représentants.",
      },
      {
        id: "siege",
        name: "Justificatif du siège ou local",
        description: "Adresse envisagée au Maroc.",
      },
    ],
    workflowSteps: baseWorkflowSteps(
      "Description du projet",
      "Informations complémentaires"
    ).filter((s) => s.key !== "capital"),
  },
};

/** Steps shown in the indicator before a legal form is chosen (full 8-step parcours). */
export const defaultCreationWorkflowSteps = baseWorkflowSteps(
  "Associés / gérance",
  "Capital et apports"
);

export const legalFormSlugs = Object.keys(legalFormConfigs) as LegalFormSlug[];

export function getLegalFormConfig(slug: LegalFormSlug): LegalFormConfig {
  return legalFormConfigs[slug];
}

export function isLegalFormSlug(value: string | null): value is LegalFormSlug {
  return value !== null && value in legalFormConfigs;
}

export function getActiveWorkflowSteps(config: LegalFormConfig) {
  return config.workflowSteps;
}

export function getLegalFormOptions() {
  return legalFormSlugs.map((slug) => ({
    slug,
    label: legalFormConfigs[slug].label,
    description: legalFormConfigs[slug].description,
  }));
}

/** For filiale: Moroccan subsidiary forms only */
export const subsidiaryMoroccanFormOptions: LegalFormSlug[] = [
  "sarl",
  "sarl-au",
  "sa",
  "sas",
];
