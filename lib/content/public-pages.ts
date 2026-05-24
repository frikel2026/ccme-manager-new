export type ServicePageContent = {
  title: string;
  description: string;
  features: string[];
  backHref?: string;
  backLabel?: string;
  showWorkflow?: boolean;
};

export const creationPages: Record<string, ServicePageContent> = {
  index: {
    title: "Création d'entreprise",
    description:
      "Constitution de sociétés au Maroc avec accompagnement juridique complet, de la rédaction des statuts à l'immatriculation.",
    features: [
      "Choix de la forme juridique adaptée",
      "Rédaction des statuts et actes constitutifs",
      "Formalités OMPIC et registre de commerce",
    ],
    showWorkflow: true,
  },
  sarl: {
    title: "Création SARL",
    description:
      "Société à responsabilité limitée — forme juridique la plus répandue pour les PME marocaines.",
    features: [
      "Capital minimum flexible",
      "Gérance simplifiée",
      "Responsabilité limitée aux apports",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
  "sarl-au": {
    title: "Création SARL AU",
    description:
      "SARL à associé unique — idéale pour les entrepreneurs individuels souhaitant une structure séparée.",
    features: [
      "Un seul associé",
      "Formalités allégées",
      "Protection du patrimoine personnel",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
  sas: {
    title: "Création SAS",
    description:
      "Société par actions simplifiée — flexibilité statutaire et gouvernance adaptable.",
    features: [
      "Statuts sur mesure",
      "Président et organes flexibles",
      "Adaptée aux projets structurants",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
  sa: {
    title: "Création SA",
    description:
      "Société anonyme — structure adaptée aux projets de grande envergure et levées de fonds.",
    features: [
      "Capital minimum réglementé",
      "Conseil d'administration ou directoire",
      "Gouvernance renforcée",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
  filiale: {
    title: "Création de filiale",
    description:
      "Établissement d'une filiale marocaine rattachée à une société mère nationale ou étrangère.",
    features: [
      "Analyse de la structure groupe",
      "Actes de filiation et statuts",
      "Conformité réglementaire locale",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
  succursale: {
    title: "Création de succursale",
    description:
      "Ouverture d'une succursale au Maroc pour une entité étrangère sans personnalité morale distincte.",
    features: [
      "Enregistrement au registre de commerce",
      "Représentant légal local",
      "Comptabilité autonome obligatoire",
    ],
    backHref: "/creation-entreprise",
    backLabel: "Création d'entreprise",
  },
};

export const modificationPages: Record<string, ServicePageContent> = {
  index: {
    title: "Modification d'entreprise",
    description:
      "Gestion des modifications statutaires et formalités administratives pour votre société marocaine.",
    features: [
      "Changements de gouvernance",
      "Modifications de capital et d'activité",
      "Procédures de dissolution et liquidation",
    ],
    showWorkflow: true,
  },
  "changement-gerant": {
    title: "Changement de gérant",
    description: "Nomination ou révocation du gérant avec mise à jour des registres légaux.",
    features: ["PV de décision", "Déclaration sur l'honneur", "Publication OMPIC"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "transfert-siege": {
    title: "Transfert de siège social",
    description: "Changement d'adresse du siège social avec formalités OMPIC.",
    features: ["PV de décision", "Justificatif de nouveau siège", "Mise à jour RC"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "changement-activite": {
    title: "Changement d'activité",
    description: "Modification de l'objet social et des activités exercées.",
    features: ["PV d'assemblée", "Statuts mis à jour", "Déclaration fiscale"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "changement-denomination": {
    title: "Changement de dénomination",
    description: "Modification de la raison sociale de la société.",
    features: ["Certificat négatif", "PV de décision", "Statuts mis à jour"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "augmentation-capital": {
    title: "Augmentation de capital",
    description: "Augmentation du capital social par apports en numéraire ou en nature.",
    features: ["PV d'AGE", "Rapport du commissaire aux apports", "Statuts mis à jour"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "cession-parts": {
    title: "Cession de parts sociales",
    description: "Transfert de parts entre associés ou à des tiers avec agrément si nécessaire.",
    features: ["Acte de cession", "Agrément des associés", "Mise à jour du registre"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  dissolution: {
    title: "Dissolution",
    description: "Procédure de dissolution anticipée de la société.",
    features: ["PV de dissolution", "Bilan de dissolution", "Publication légale"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  liquidation: {
    title: "Liquidation",
    description: "Liquidation des actifs et clôture définitive de la société.",
    features: ["Nomination du liquidateur", "Inventaire des actifs", "Comptes de liquidation"],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "reduction-capital": {
    title: "Réduction de capital",
    description:
      "Réduction du capital social motivée par des pertes ou un remboursement d'apports aux associés.",
    features: [
      "PV d'assemblée générale extraordinaire",
      "Rapport du commissaire aux comptes",
      "Mise à jour des statuts et du RC",
    ],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "mise-a-jour-statuts": {
    title: "Mise à jour des statuts",
    description:
      "Refonte ou actualisation des statuts pour intégrer plusieurs modifications votées en assemblée.",
    features: [
      "Statuts consolidés",
      "PV d'assemblée",
      "Dépôt OMPIC et tribunal",
    ],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "pouvoirs-signataire": {
    title: "Pouvoirs / signataire autorisé",
    description:
      "Délégation de pouvoirs ou désignation d'un mandataire pour représenter la société.",
    features: [
      "Procès-verbal de désignation",
      "Procuration spéciale",
      "Mise à jour des spécimens de signature",
    ],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
  "transformation-forme-juridique": {
    title: "Transformation de forme juridique",
    description:
      "Transformation d'une SARL en SA (ou inversement), passage d'AU vers pluri-associés, etc.",
    features: [
      "Rapport sur la transformation",
      "PV d'AGE et nouveaux statuts",
      "Formalités OMPIC, RC et fiscales",
    ],
    backHref: "/modification-entreprise",
    backLabel: "Modification d'entreprise",
    showWorkflow: true,
  },
};
