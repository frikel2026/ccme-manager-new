/**
 * Types partagés du moteur de modification légale CCME.
 */

// ─── Input ─────────────────────────────────────────────────────────────────

/** Une modification sélectionnée dans le formulaire. */
export type ModificationInput = {
  id: string;
  code: string;
  subtypeCode?: string | null;
  label?: string;
  variables?: Record<string, string>;
  selectedClauseCodes?: string[];
};

// ─── Document requirements (base table) ─────────────────────────────────────

export type FormalityDocRequirement = {
  modification_code: string;
  modification_subtype_code: string | null;
  legal_form_code: string | null;
  document_type: string;
  document_label: string;
  is_required: boolean;
  is_default_checked: boolean;
  can_be_unchecked: boolean;
  generation_order: number;
  requires_template: boolean;
  merge_key: string | null;
};

// ─── Template lookup ─────────────────────────────────────────────────────────

export type TemplateMatch = {
  id: string;
  file_name: string;
  file_data: unknown;
  priority: number;
};

// ─── Merged checklist item ────────────────────────────────────────────────────

export type ChecklistItem = {
  /** Clé de déduplication (= merge_key ?? document_type). */
  documentType: string;
  documentLabel: string;
  isRequired: boolean;
  isDefaultChecked: boolean;
  canBeUnchecked: boolean;
  generationOrder: number;
  /** Quelles modifications sources ont demandé ce document. */
  sourceModifications: string[];
  /** Template sélectionné (si trouvé). */
  templateId: string | null;
  templateFileName: string | null;
  templateStatus: "found" | "missing";
};

// ─── Clause ──────────────────────────────────────────────────────────────────

export type AvailableClause = {
  clauseCode: string;
  clauseLabel: string;
  modificationCode: string;
  modificationSubtypeCode: string | null;
  documentType: string | null;
  clauseText: string;
  variables: string[];
};

// ─── Checklist response ───────────────────────────────────────────────────────

export type MergedChecklist = {
  documents: ChecklistItem[];
  availableClauses: AvailableClause[];
  isMixed: boolean;
  modifications: ModificationInput[];
};

// ─── Mixed document types ─────────────────────────────────────────────────────

/** Types de documents spécifiques aux modifications mixtes. */
export const MIXED_DOCUMENT_TYPES = {
  PV: "pv_mixed_modification",
  STATUTS: "statuts_mis_a_jour_mixed",
  DECLARATION: "declaration_modificative_mixed",
  RC: "rc_modificatif_mixed",
} as const;

/** Types qui sont fusionnés en version mixte quand plusieurs modifications les requièrent. */
export const FUSIONABLE_TYPES = new Set([
  "pv_age",
  "statuts_mis_a_jour",
  "declaration_modificative",
  "rc_modificatif",
]);

export const MIXED_SUBSTITUTIONS: Record<string, string> = {
  pv_age: MIXED_DOCUMENT_TYPES.PV,
  statuts_mis_a_jour: MIXED_DOCUMENT_TYPES.STATUTS,
  declaration_modificative: MIXED_DOCUMENT_TYPES.DECLARATION,
  rc_modificatif: MIXED_DOCUMENT_TYPES.RC,
};

export const MIXED_LABELS: Record<string, string> = {
  [MIXED_DOCUMENT_TYPES.PV]:
    "PV AGE — modification combinée (transfert de siège + changements multiples)",
  [MIXED_DOCUMENT_TYPES.STATUTS]: "Statuts mis à jour (version consolidée — modification mixte)",
  [MIXED_DOCUMENT_TYPES.DECLARATION]: "Déclaration modificative (modification mixte)",
  [MIXED_DOCUMENT_TYPES.RC]: "RC modificatif (modification mixte)",
};
