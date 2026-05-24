import type { LegalActType } from "./types";

export const legalActTypes: LegalActType[] = [
  {
    id: "company-creation",
    slug: "creation-societe",
    label: "Company creation",
    labelFr: "Création de société",
    description:
      "Constitution d'une nouvelle personne morale (SARL, SA, SAS, etc.).",
    category: "constitution",
    estimatedDays: 15,
    requiredDocuments: [
      "Statuts",
      "PV de nomination",
      "Identité des associés",
      "Justificatif de siège",
    ],
    publicHref: "/creation-entreprise",
  },
  {
    id: "company-modification",
    slug: "modification-societe",
    label: "Company modification",
    labelFr: "Modification de société",
    description: "Mise à jour des statuts ou clauses statutaires.",
    category: "modification",
    estimatedDays: 10,
    requiredDocuments: ["Statuts mis à jour", "PV d'AGE/AGO"],
    publicHref: "/modification-entreprise",
  },
  {
    id: "registered-office-transfer",
    slug: "transfert-siege",
    label: "Transfer of registered office",
    labelFr: "Transfert de siège social",
    description: "Changement d'adresse du siège social.",
    category: "modification",
    estimatedDays: 8,
    requiredDocuments: [
      "PV de décision",
      "Bail ou titre de propriété",
      "Formulaire OMPIC",
    ],
    publicHref: "/modification-entreprise/transfert-siege",
  },
  {
    id: "manager-change",
    slug: "changement-gerant",
    label: "Change of manager",
    labelFr: "Changement de gérant",
    description: "Nomination ou révocation du gérant.",
    category: "governance",
    estimatedDays: 7,
    requiredDocuments: ["PV de nomination", "Déclaration sur l'honneur"],
    publicHref: "/modification-entreprise/changement-gerant",
  },
  {
    id: "share-transfer",
    slug: "cession-parts",
    label: "Share transfer",
    labelFr: "Cession de parts sociales",
    description: "Transfert de titres entre associés ou tiers.",
    category: "capital",
    estimatedDays: 12,
    requiredDocuments: [
      "Acte de cession",
      "Agrément si nécessaire",
      "Mise à jour associés",
    ],
    publicHref: "/modification-entreprise/cession-parts",
  },
  {
    id: "capital-increase",
    slug: "augmentation-capital",
    label: "Capital increase",
    labelFr: "Augmentation de capital",
    description: "Augmentation du capital social par apports.",
    category: "capital",
    estimatedDays: 14,
    requiredDocuments: [
      "PV d'AGE",
      "Rapport du commissaire aux apports",
      "Statuts mis à jour",
    ],
    publicHref: "/modification-entreprise/augmentation-capital",
  },
  {
    id: "activity-change",
    slug: "changement-activite",
    label: "Change of business activity",
    labelFr: "Changement d'activité",
    description: "Modification de l'objet social.",
    category: "activity",
    estimatedDays: 9,
    requiredDocuments: ["PV de décision", "Statuts mis à jour"],
    publicHref: "/modification-entreprise/changement-activite",
  },
  {
    id: "name-change",
    slug: "changement-denomination",
    label: "Change of company name",
    labelFr: "Changement de dénomination",
    description: "Modification de la raison sociale.",
    category: "modification",
    estimatedDays: 8,
    requiredDocuments: [
      "Certificat négatif",
      "PV de décision",
      "Statuts mis à jour",
    ],
    publicHref: "/modification-entreprise/changement-denomination",
  },
  {
    id: "dissolution",
    slug: "dissolution",
    label: "Dissolution",
    labelFr: "Dissolution",
    description: "Décision de dissolution de la société.",
    category: "termination",
    estimatedDays: 10,
    requiredDocuments: ["PV de dissolution", "Bilan de dissolution"],
    publicHref: "/modification-entreprise/dissolution",
  },
  {
    id: "liquidation",
    slug: "liquidation",
    label: "Liquidation",
    labelFr: "Liquidation",
    description: "Procédure de liquidation des actifs.",
    category: "termination",
    estimatedDays: 30,
    requiredDocuments: [
      "Nomination du liquidateur",
      "Inventaire",
      "Comptes de liquidation",
    ],
    publicHref: "/modification-entreprise/liquidation",
  },
];

export function getLegalActTypeById(id: string): LegalActType | undefined {
  return legalActTypes.find((act) => act.id === id);
}

export function getLegalActTypeBySlug(slug: string): LegalActType | undefined {
  return legalActTypes.find((act) => act.slug === slug);
}
