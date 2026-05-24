import { legalErpTemplates } from "./templates";

export type TemplateVariable = {
  key: string;
  label: string;
  description: string;
  example?: string;
};

export const commonTemplateVariables: TemplateVariable[] = [
  {
    key: "denomination_sociale",
    label: "Dénomination sociale",
    description: "Raison sociale de la société",
    example: "ALPHA SARL",
  },
  {
    key: "siege_social",
    label: "Siège social",
    description: "Adresse du siège",
    example: "Casablanca, Maroc",
  },
  {
    key: "capital_social",
    label: "Capital social",
    description: "Montant du capital",
    example: "100 000 MAD",
  },
  {
    key: "objet_social",
    label: "Objet social",
    description: "Activité principale",
    example: "Conseil et services",
  },
];

export const templateVariablesByTemplateId: Record<string, TemplateVariable[]> = {
  "tpl-statuts": [
    ...commonTemplateVariables,
    {
      key: "repartition_parts",
      label: "Répartition des parts",
      description: "Tableau des associés",
    },
  ],
  "tpl-rc": [
    ...commonTemplateVariables,
    {
      key: "numero_certificat_negatif",
      label: "N° certificat négatif",
      description: "Référence du certificat négatif OMPIC",
      example: "CN-2026-0001",
    },
  ],
  "tpl-procuration": [
    {
      key: "mandant",
      label: "Mandant",
      description: "Client donnant pouvoir",
    },
    {
      key: "mandataire",
      label: "Mandataire",
      description: "CCME ou représentant",
      example: "Cabinet CCME",
    },
  ],
  "tpl-bail-commercial": [
    { key: "bailleur", label: "Bailleur", description: "Propriétaire du local" },
    { key: "preneur", label: "Preneur", description: "Société locataire" },
    {
      key: "loyer_mensuel",
      label: "Loyer mensuel",
      description: "Montant du loyer commercial",
      example: "8 000 MAD",
    },
  ],
};

export function getVariablesForTemplate(templateId: string): TemplateVariable[] {
  return (
    templateVariablesByTemplateId[templateId] ??
    commonTemplateVariables.slice(0, 4)
  );
}

export function getAllTemplateVariableBindings() {
  return legalErpTemplates.map((template) => ({
    template,
    variables: getVariablesForTemplate(template.id),
  }));
}
