/**
 * Catalogue des actes juridiques — étape 6 (rédaction).
 * Correspondance avec public.document_templates (slug ou file_name).
 */

export type CreationActDocumentKey =
  | "statuts"
  | "rc"
  | "procuration"
  | "bail"
  | "domiciliation"
  | "aac050b"
  | "adm050"
  | "adhesion";

export type CreationActDocumentDefinition = {
  key: CreationActDocumentKey;
  label: string;
  /** Noms de fichier attendus dans Gestion des modèles */
  fileNames: string[];
  /** Slugs connus (upload-templates / seed) */
  slugHints: string[];
};

export const CREATION_ACT_DOCUMENTS: CreationActDocumentDefinition[] = [
  {
    key: "statuts",
    label: "Statuts de constitution",
    fileNames: ["statuts.docx", "STATUTS.doc", "statuts.doc"],
    slugHints: ["tpl-statuts", "statuts"],
  },
  {
    key: "rc",
    label: "Demande RC",
    fileNames: ["rc.docx", "RC.doc", "rc.doc"],
    slugHints: ["tpl-rc", "rc"],
  },
  {
    key: "procuration",
    label: "Procuration spéciale",
    fileNames: ["procuration.docx", "procuration.doc"],
    slugHints: ["tpl-procuration", "procuration"],
  },
  {
    key: "bail",
    label: "Contrat de bail commercial",
    fileNames: ["bail.docx", "bail.doc"],
    slugHints: ["tpl-bail-commercial", "bail"],
  },
  {
    key: "domiciliation",
    label: "Domiciliation",
    fileNames: ["domiciliation.docx", "domiciliation.doc"],
    slugHints: ["tpl-demande", "domiciliation"],
  },
  {
    key: "aac050b",
    label: "Formulaire DGI AAC050B",
    fileNames: ["aac050b.docx", "aac050b.doc"],
    slugHints: ["tpl-aac-50b", "aac050b", "aac_50b"],
  },
  {
    key: "adm050",
    label: "Formulaire DGI ADM050",
    fileNames: ["adm050.docx", "adm050.doc"],
    slugHints: ["tpl-adm-50b", "adm050", "adm_50b"],
  },
  {
    key: "adhesion",
    label: "Demande d'adhésion",
    fileNames: ["adhesion.docx", "adhesion.doc"],
    slugHints: ["tpl-adhesion", "adhesion"],
  },
];

export type TemplateListItem = {
  id: string;
  slug: string;
  file_name: string;
  title: string;
  file_extension: string;
  file_size_bytes: number;
  operation_type: string;
  document_type: string;
  updated_at: string;
};

export type ActDocumentStatus = "missing_template" | "ready_to_generate" | "generated";

export type ResolvedActDocument = {
  definition: CreationActDocumentDefinition;
  status: ActDocumentStatus;
  template: TemplateListItem | null;
  missingMessage: string | null;
};

function normalizeName(value: string): string {
  return value.trim().toLowerCase();
}

/** Associe chaque acte du catalogue à un modèle Supabase (slug ou file_name). */
export function resolveActDocuments(
  templates: TemplateListItem[]
): ResolvedActDocument[] {
  return CREATION_ACT_DOCUMENTS.map((definition) => {
    const template =
      templates.find((t) => {
        const file = normalizeName(t.file_name);
        const slug = normalizeName(t.slug);
        return (
          definition.fileNames.some((f) => normalizeName(f) === file) ||
          definition.slugHints.some(
            (hint) => slug === normalizeName(hint) || slug.includes(normalizeName(hint))
          )
        );
      }) ?? null;

    if (!template) {
      return {
        definition,
        status: "missing_template",
        template: null,
        missingMessage:
          "Modèle non encore importé dans Gestion des modèles.",
      };
    }

    return {
      definition,
      status: "ready_to_generate",
      template,
      missingMessage: null,
    };
  });
}
