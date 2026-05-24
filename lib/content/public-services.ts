export type PublicService = {
  title: string;
  description: string;
  href: string;
  features: string[];
};

export const publicServices: PublicService[] = [
  {
    title: "Création d'entreprise",
    description: "Constitution de sociétés et formalités OMPIC.",
    href: "/creation-entreprise",
    features: ["SARL, SAS, SA", "Filiale et succursale", "Accompagnement complet"],
  },
  {
    title: "Modification d'entreprise",
    description: "Statuts, gérants, capital, activité et dénomination.",
    href: "/modification-entreprise",
    features: ["Actes statutaires", "Formalités RC", "Suivi en ligne"],
  },
  {
    title: "Comptabilité en ligne",
    description: "Tenue comptable et reporting financier.",
    href: "/comptabilite-en-ligne",
    features: ["Saisie et contrôle", "États financiers", "Reporting mensuel"],
  },
  {
    title: "Fiscalité",
    description: "Veille fiscale et conformité réglementaire.",
    href: "/fiscalite",
    features: ["Déclarations TVA, IS, IR", "Optimisation légale", "Veille réglementaire"],
  },
  {
    title: "Paie & CNSS",
    description: "Gestion de la paie et déclarations sociales.",
    href: "/paie-cnss",
    features: ["Bulletins de paie", "Déclarations CNSS", "Dossiers du personnel"],
  },
  {
    title: "Dépôt de marque",
    description: "Protection de votre marque commerciale.",
    href: "/depot-marque",
    features: ["Recherche d'antériorité", "Dépôt OMPIC", "Suivi certificat"],
  },
  {
    title: "Coffre-fort documentaire",
    description: "Archivage sécurisé de vos documents.",
    href: "/coffre-fort-documentaire",
    features: ["Stockage chiffré", "Organisation par dossier", "Accès contrôlé"],
  },
  {
    title: "Calendrier fiscal",
    description: "Échéances fiscales et alertes personnalisées.",
    href: "/calendrier-fiscal",
    features: ["TVA, IS, IR, CNSS", "Alertes", "Vue mensuelle"],
  },
];

export const fiscaliteContent = {
  title: "Fiscalité",
  description:
    "Accompagnement fiscal complet pour les entreprises marocaines : déclarations, veille réglementaire et conformité.",
  features: [
    "Déclarations TVA, IS et IR professionnel",
    "Accompagnement lors des contrôles fiscaux",
    "Veille réglementaire et alertes personnalisées",
    "Optimisation fiscale dans le cadre légal",
  ],
};

export const paieCnssContent = {
  title: "Paie & CNSS",
  description:
    "Externalisation de la paie, bulletins de salaire et déclarations sociales pour vos équipes au Maroc.",
  features: [
    "Établissement des bulletins de paie",
    "Déclarations CNSS et DAMANCOM",
    "Gestion des contrats et dossiers du personnel",
    "Conformité avec le Code du travail marocain",
  ],
};

export const coffreFortContent = {
  title: "Coffre-fort documentaire",
  description:
    "Centralisez et sécurisez l'ensemble de vos documents juridiques, comptables et fiscaux dans un espace numérique dédié.",
  features: [
    "Stockage chiffré et sauvegarde automatique",
    "Classement par dossier, client et catégorie",
    "Historique des versions et accès contrôlé",
    "Partage sécurisé avec votre équipe CCME",
  ],
};
