/**
 * Catalogue des modèles statiques dans public/templates/
 * Servent de source locale (dev) avant import Supabase.
 */

export type PublicTemplateDef = {
  /** Nom du fichier dans public/templates/ */
  fileName: string;
  /** URL publique Next.js */
  publicPath: string;
  /** ID métier aligné lib/legal-erp/templates.ts */
  erpId: string;
  title: string;
  documentType: string;
  description?: string;
};

export const PUBLIC_TEMPLATES: PublicTemplateDef[] = [
  {
    fileName: "statuts.docx",
    publicPath: "/templates/statuts.docx",
    erpId: "tpl-statuts",
    title: "Statuts de constitution",
    documentType: "statuts",
  },
  {
    fileName: "rc.docx",
    publicPath: "/templates/rc.docx",
    erpId: "tpl-rc",
    title: "Demande d'immatriculation au registre de commerce",
    documentType: "demande_rc",
  },
  {
    fileName: "procuration.docx",
    publicPath: "/templates/procuration.docx",
    erpId: "tpl-procuration",
    title: "Procuration spéciale pour formalités",
    documentType: "pouvoir_formalites",
  },
  {
    fileName: "domiciliation.docx",
    publicPath: "/templates/domiciliation.docx",
    erpId: "tpl-demande",
    title: "Demande administrative / domiciliation",
    documentType: "demande_administrative",
    description: "Équivalent demande.docx (domiciliation, formalités)",
  },
  {
    fileName: "bail.docx",
    publicPath: "/templates/bail.docx",
    erpId: "tpl-bail-commercial",
    title: "Contrat de bail commercial",
    documentType: "justificatif_siege_social",
  },
  {
    fileName: "aac050b.docx",
    publicPath: "/templates/aac050b.docx",
    erpId: "tpl-aac-50b",
    title: "Formulaire DGI AAC 050b",
    documentType: "autre",
    description: "Ancien nom fichier : aac_50b_16.docx",
  },
  {
    fileName: "adm050.docx",
    publicPath: "/templates/adm050.docx",
    erpId: "tpl-adm-50b",
    title: "Formulaire DGI ADM 050",
    documentType: "autre",
    description: "Ancien nom fichier : adm_50b_16.docx",
  },
  {
    fileName: "adhesion.docx",
    publicPath: "/templates/adhesion.docx",
    erpId: "tpl-adhesion",
    title: "Demande d'adhésion",
    documentType: "demande_adhesion",
  },
];

export function getPublicTemplateByFileName(fileName: string): PublicTemplateDef | undefined {
  return PUBLIC_TEMPLATES.find((t) => t.fileName === fileName);
}

export function getPublicTemplateByErpId(erpId: string): PublicTemplateDef | undefined {
  return PUBLIC_TEMPLATES.find((t) => t.erpId === erpId);
}
