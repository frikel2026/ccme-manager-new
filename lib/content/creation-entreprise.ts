import type { LegalFormSlug } from "@/lib/creation-entreprise/types";

export type CreationCompanySlug = LegalFormSlug;

export type CreationDetailContent = {
  slug: CreationCompanySlug;
  title: string;
  shortLabel: string;
  cardSummary: string;
  description: string;
  advantages: string[];
  requiredDocuments: string[];
};

export type CreationWorkflowStepKey =
  | "demande"
  | "societe"
  | "associes"
  | "capital"
  | "documents"
  | "redaction"
  | "depot"
  | "cloture";

/** Étapes du parcours CCME — création de société (affichage hub + pages détail). */
export const creationWorkflowSteps: {
  step: number;
  label: string;
  key: CreationWorkflowStepKey;
  href: string;
  hint: string;
}[] = [
  {
    step: 1,
    label: "Demande",
    key: "demande",
    href: "/creation-entreprise/demande",
    hint: "Collecte de votre besoin et validation de la faisabilité.",
  },
  {
    step: 2,
    label: "Informations société",
    key: "societe",
    href: "/creation-entreprise/demande?step=societe",
    hint: "Raison sociale, objet social, siège et capital — paramètres du projet.",
  },
  {
    step: 3,
    label: "Associés / gérance",
    key: "associes",
    href: "/creation-entreprise/demande?step=associes",
    hint: "Répartition des parts, gérant ou organes de direction.",
  },
  {
    step: 4,
    label: "Capital et apports",
    key: "capital",
    href: "/creation-entreprise/demande?step=capital",
    hint: "Table de répartition du capital selon la forme juridique.",
  },
  {
    step: 5,
    label: "Documents",
    key: "documents",
    href: "/creation-entreprise/demande?step=documents",
    hint: "Pièces d'identité, justificatifs et pièces complémentaires.",
  },
  {
    step: 6,
    label: "Rédaction des actes",
    key: "redaction",
    href: "/creation-entreprise/demande?step=redaction",
    hint: "Statuts, PV et actes constitutifs rédigés par le cabinet.",
  },
  {
    step: 7,
    label: "Dépôt et immatriculation",
    key: "depot",
    href: "/creation-entreprise/demande?step=depot",
    hint: "OMPIC, RC et déclarations initiales selon le dossier.",
  },
  {
    step: 8,
    label: "Clôture du dossier",
    key: "cloture",
    href: "/creation-entreprise/demande?step=cloture",
    hint: "Remise des documents définitifs et points de vigilance.",
  },
];

export const creationDemandeBasePath = "/creation-entreprise/demande";

export const creationDetailBySlug: Record<CreationCompanySlug, CreationDetailContent> = {
  sarl: {
    slug: "sarl",
    title: "Création de SARL",
    shortLabel: "SARL",
    cardSummary:
      "Forme la plus courante pour les PME : associés, gérance et responsabilité limitée aux apports.",
    description:
      "La société à responsabilité limitée (SARL) permet de structurer votre activité avec un cadre juridique clair, une gouvernance souple et une séparation patrimoniale entre vous et la société. CCME vous accompagne de la faisabilité jusqu’à l’immatriculation au registre de commerce.",
    advantages: [
      "Responsabilité des associés limitée aux apports",
      "Gérance centralisée : pilotage opérationnel simplifié",
      "Adaptée aux projets commerciaux, industriels ou de services",
      "Image professionnelle auprès des partenaires et des banques",
    ],
    requiredDocuments: [
      "CIN ou passeport des associés et du futur gérant",
      "Justificatif de domicile du siège (bail, promesse ou attestation)",
      "Certificat négatif de dénomination (délivré dans le cadre du dossier)",
      "Attestation de dépôt de capital (banque ou établissement agréé)",
      "Fiche projet : activité, associés, quote-parts et capital envisagé",
    ],
  },
  "sarl-au": {
    slug: "sarl-au",
    title: "Création de SARL à associé unique",
    shortLabel: "SARL AU",
    cardSummary:
      "Une seule personne détient la totalité des parts : idéal pour lancer une structure dédiée à votre activité.",
    description:
      "La SARL à associé unique (SARL AU) convient lorsqu’un seul associé souhaite bénéficier du statut de SARL sans multiplier les interlocuteurs. CCME prépare les statuts, les actes de nomination et suit les formalités auprès des autorités compétentes.",
    advantages: [
      "Associé unique : décisions et parts simplifiées",
      "Même régime juridique de base qu’une SARL classique",
      "Séparation patrimoniale entre l’entrepreneur et la société",
      "Montée en charge possible vers une SARL multi-associés ultérieurement",
    ],
    requiredDocuments: [
      "CIN ou passeport de l’associé unique et du gérant (si distinct)",
      "Justificatif du siège social",
      "Attestation de dépôt de capital",
      "Fiche projet : activité, capital et quote-part unique",
    ],
  },
  sas: {
    slug: "sas",
    title: "Création de SAS",
    shortLabel: "SAS",
    cardSummary:
      "Statuts sur mesure et organes flexibles : adaptée aux projets en équipe et aux évolutions rapides.",
    description:
      "La société par actions simplifiée (SAS) offre une grande liberté contractuelle pour organiser la prise de décision et la rémunération des dirigeants. CCME vous aide à poser des statuts équilibrés et conformes au droit marocain avant dépôt et immatriculation.",
    advantages: [
      "Statuts personnalisables (président, organes, clauses spécifiques)",
      "Actions : transmission et évolution du capital facilitées",
      "Cadre adapté aux associés qui co-investissent et co-pilotent",
      "Image institutionnelle solide pour les partenariats",
    ],
    requiredDocuments: [
      "CIN ou passeport des actionnaires et du président",
      "Justificatif du siège social",
      "Attestation de dépôt de capital",
      "Projet de statuts et répartition des actions (brouillon accepté)",
    ],
  },
  sa: {
    slug: "sa",
    title: "Création de SA",
    shortLabel: "SA",
    cardSummary:
      "Structure adaptée aux grands projets, levées de fonds et gouvernance renforcée.",
    description:
      "La société anonyme (SA) s’adresse aux opérations structurantes nécessitant un capital social élevé et des organes de surveillance. CCME coordonne la rédaction des actes, les déclarations et le calendrier de formalités jusqu’à l’immatriculation.",
    advantages: [
      "Capital-actions adapté aux projets d’envergure",
      "Conseil d’administration ou directoire selon votre gouvernance",
      "Transmission d’actions et entrée d’investisseurs facilitées",
      "Cadre exigeant et reconnu sur le marché",
    ],
    requiredDocuments: [
      "CIN ou passeport des fondateurs et du premier président / administrateurs",
      "Justificatif du siège social",
      "Attestation de dépôt de capital (selon montant et exigences)",
      "Projet de statuts, capital et répartition des actions",
      "Lettre de mission ou mandat pour les formalités (si tiers)",
    ],
  },
  filiale: {
    slug: "filiale",
    title: "Création de filiale marocaine",
    shortLabel: "Filiale",
    cardSummary:
      "Implantation d’une personne morale marocaine rattachée à une société mère nationale ou étrangère.",
    description:
      "La filiale dispose de sa propre personnalité juridique tout en restant liée au groupe. CCME structure le dossier : lien de contrôle, statuts, capital et représentation locale, puis enchaîne sur les formalités d’immatriculation.",
    advantages: [
      "Autonomie juridique et comptable de l’entité locale",
      "Alignement avec la stratégie groupe et les exigences des investisseurs",
      "Ouverture au marché marocain avec une entité dédiée",
      "Accompagnement sur les actes de groupe et la conformité locale",
    ],
    requiredDocuments: [
      "Statuts ou extrait d’immatriculation de la société mère",
      "Pouvoirs des signataires et résolution de création de filiale",
      "CIN ou passeport des représentants et dirigeants locaux",
      "Justificatif du siège au Maroc",
      "Fiche projet : activité, capital et organes de la filiale",
    ],
  },
  succursale: {
    slug: "succursale",
    title: "Création de succursale",
    shortLabel: "Succursale",
    cardSummary:
      "Antenne locale sans personnalité morale distincte : enregistrement et représentation au Maroc.",
    description:
      "La succursale permet à une entité étrangère d’exercer une activité au Maroc via un établissement secondaire. CCME prépare le dossier d’enregistrement, désigne la représentation locale et vous guide sur les obligations comptables et fiscales associées.",
    advantages: [
      "Mise en place plus directe qu’une filiale dans certains cas",
      "Pilotage depuis la tête de groupe avec une présence locale",
      "Accompagnement sur les obligations d’enregistrement et de déclaration",
      "Coordination avec vos équipes juridiques et fiscales internes",
    ],
    requiredDocuments: [
      "Documents de la société mère (immatriculation, pouvoirs)",
      "Décision d’ouverture de succursale et mandat du représentant",
      "CIN ou passeport du représentant au Maroc",
      "Justificatif du siège de la succursale",
      "Description de l’activité exercée au Maroc",
    ],
  },
  snc: {
    slug: "snc",
    title: "Création de SNC",
    shortLabel: "SNC",
    cardSummary:
      "Société en nom collectif — associés avec responsabilité solidaire.",
    description:
      "La SNC convient à des projets entre associés qui acceptent une responsabilité étendue. CCME structure le dossier et valide la conformité juridique avant immatriculation.",
    advantages: [
      "Structure simple entre associés de confiance",
      "Gestion souple par un ou plusieurs gérants",
      "Accompagnement CCME sur les risques de responsabilité",
    ],
    requiredDocuments: [
      "CIN ou passeport des associés",
      "Justificatif du siège social",
      "Certificat négatif",
      "Fiche de répartition des apports",
    ],
  },
  scs: {
    slug: "scs",
    title: "Création de SCS",
    shortLabel: "SCS",
    cardSummary:
      "Commandités et commanditaires — rôles distincts et validation juridique.",
    description:
      "La société en commandite simple sépare les associés commandités et commanditaires. CCME vous aide à formaliser les rôles et les pouvoirs de gestion.",
    advantages: [
      "Structuration claire des rôles",
      "Accompagnement sur la gérance des commandités",
      "Validation juridique avant dépôt",
    ],
    requiredDocuments: [
      "CIN ou passeport des associés",
      "Justificatif du siège social",
      "Certificat négatif",
      "Fiche descriptive des rôles",
    ],
  },
  "societe-civile": {
    slug: "societe-civile",
    title: "Création de société civile",
    shortLabel: "Société civile",
    cardSummary:
      "Objet civil — activité compatible avec le régime des sociétés civiles.",
    description:
      "La société civile s'adresse à des activités non commerciales ou à vocation civile. CCME vérifie la compatibilité de l'objet social avant constitution.",
    advantages: [
      "Cadre adapté aux activités civiles",
      "Flexibilité entre associés",
      "Conseil CCME sur les limites d'objet",
    ],
    requiredDocuments: [
      "CIN ou passeport des associés",
      "Justificatif du siège",
      "Description de l'objet civil",
    ],
  },
  autre: {
    slug: "autre",
    title: "Autre forme juridique",
    shortLabel: "Autre",
    cardSummary:
      "Projet spécifique — CCME analyse et propose la structure adaptée.",
    description:
      "Pour tout projet ne correspondant pas aux formes standards, décrivez votre besoin. CCME étudiera le dossier et confirmera la structure juridique appropriée.",
    advantages: [
      "Analyse personnalisée par le cabinet",
      "Proposition de structure sur mesure",
      "Accompagnement complet après validation",
    ],
    requiredDocuments: [
      "Note descriptive du projet",
      "Pièces d'identité des intervenants",
    ],
  },
};

export const creationCompanyOptions: { slug: CreationCompanySlug; href: string }[] = [
  { slug: "sarl", href: "/creation-entreprise/sarl" },
  { slug: "sarl-au", href: "/creation-entreprise/sarl-au" },
  { slug: "sas", href: "/creation-entreprise/sas" },
  { slug: "sa", href: "/creation-entreprise/sa" },
  { slug: "snc", href: "/creation-entreprise/snc" },
  { slug: "scs", href: "/creation-entreprise/scs" },
  { slug: "societe-civile", href: "/creation-entreprise/societe-civile" },
  { slug: "filiale", href: "/creation-entreprise/filiale" },
  { slug: "succursale", href: "/creation-entreprise/succursale" },
  { slug: "autre", href: "/creation-entreprise/autre" },
];
