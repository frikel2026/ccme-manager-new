import {
  CREATION_ACT_DOCUMENTS,
  resolveActDocuments,
  type TemplateListItem,
} from "@/lib/creation-entreprise/creation-act-documents";
import {
  buildClauseVariablesFromCatalog,
  listAvailableClauses,
  loadClauseCatalog,
  loadTemplateClauseRules,
  type AvailableClause,
  type ClauseSelectionContext,
} from "@/lib/legal-erp/clause-engine";
import {
  documentTypeLabels,
  getDocumentTypeLabel,
  getLegalFormLabel,
  getOperationLabel,
} from "@/lib/legal-erp/taxonomy";
import type { SupabaseClient } from "@supabase/supabase-js";

export type TemplateMappingRow = {
  id: string;
  organization_id: string;
  template_id: string;
  legal_form_code: string;
  operation_code: string;
  operation_subtype_code: string | null;
  document_type: string;
  is_required: boolean;
  generation_order: number;
  is_active: boolean;
};

export type TemplateRow = TemplateListItem & {
  legal_form_code?: string | null;
  operation_code?: string | null;
  operation_subtype_code?: string | null;
  is_active?: boolean;
};

export type SelectedDocument = {
  mappingId: string | null;
  documentType: string;
  documentLabel: string;
  isRequired: boolean;
  generationOrder: number;
  status: "ready_to_generate" | "missing_template";
  template: TemplateListItem | null;
  missingMessage: string | null;
};

export type TemplateSelectionInput = {
  organizationId: string;
  legalFormCode: string;
  operationCode: string;
  operationSubtypeCode?: string | null;
  selectedClauseCodes?: string[];
  baseVariables?: Record<string, string>;
};

export type TemplateSelectionResult = {
  legalFormCode: string;
  legalFormLabel: string;
  operationCode: string;
  operationLabel: string;
  operationSubtypeCode: string | null;
  required: SelectedDocument[];
  optional: SelectedDocument[];
  missing: SelectedDocument[];
  allDocuments: SelectedDocument[];
  variablesRequired: string[];
  availableClauses: AvailableClause[];
  clausesToInject: Record<string, string>;
  usedLegacyFallback: boolean;
};

function mappingMatchesSubtype(
  mapping: TemplateMappingRow,
  subtype: string | null | undefined
): boolean {
  if (!mapping.operation_subtype_code) return true;
  if (!subtype) return false;
  return mapping.operation_subtype_code === subtype;
}

function collectVariablesFromClauses(
  clauses: { variables: unknown }[]
): string[] {
  const keys = new Set<string>();
  for (const clause of clauses) {
    const vars = clause.variables;
    if (Array.isArray(vars)) {
      for (const v of vars) {
        if (typeof v === "string") keys.add(v);
      }
    }
  }
  return [...keys];
}

function legacyDocuments(templates: TemplateListItem[]): SelectedDocument[] {
  const resolved = resolveActDocuments(templates);
  return resolved.map((r, index) => ({
    mappingId: null,
    documentType: r.definition.key,
    documentLabel: r.definition.label,
    isRequired: true,
    generationOrder: (index + 1) * 10,
    status: r.status === "ready_to_generate" ? "ready_to_generate" : "missing_template",
    template: r.template,
    missingMessage: r.missingMessage,
  }));
}

function mappingToDocument(
  mapping: TemplateMappingRow,
  template: TemplateListItem | null
): SelectedDocument {
  const ready = Boolean(template);
  return {
    mappingId: mapping.id,
    documentType: mapping.document_type,
    documentLabel: getDocumentTypeLabel(mapping.document_type),
    isRequired: mapping.is_required,
    generationOrder: mapping.generation_order,
    status: ready ? "ready_to_generate" : "missing_template",
    template,
    missingMessage: ready
      ? null
      : "Modèle non encore importé dans Gestion des modèles.",
  };
}

/**
 * Sélectionne les modèles requis/optionnels pour un contexte juridique donné.
 */
export async function selectTemplatesForContext(
  admin: SupabaseClient,
  input: TemplateSelectionInput
): Promise<TemplateSelectionResult> {
  const subtype = input.operationSubtypeCode ?? null;
  const ctx: ClauseSelectionContext = {
    legalFormCode: input.legalFormCode,
    operationCode: input.operationCode,
    operationSubtypeCode: subtype,
    selectedClauseCodes: input.selectedClauseCodes,
    baseVariables: input.baseVariables,
  };

  const { data: mappings, error: mapError } = await admin
    .from("document_template_mappings")
    .select("*")
    .eq("organization_id", input.organizationId)
    .eq("legal_form_code", input.legalFormCode)
    .eq("operation_code", input.operationCode)
    .eq("is_active", true)
    .order("generation_order", { ascending: true });

  if (mapError) {
    throw new Error(`Mappings : ${mapError.message}`);
  }

  const filtered = (mappings ?? []).filter((m: TemplateMappingRow) =>
    mappingMatchesSubtype(m, subtype)
  ) as TemplateMappingRow[];

  const { data: allTemplates, error: tplError } = await admin
    .from("document_templates")
    .select(
      "id, slug, file_name, title, file_extension, file_size_bytes, operation_type, document_type, legal_form_code, operation_code, operation_subtype_code, updated_at"
    )
    .eq("organization_id", input.organizationId);

  if (tplError) {
    throw new Error(`Modèles : ${tplError.message}`);
  }

  const templateById = new Map(
    (allTemplates ?? []).map((t) => [t.id, t as TemplateListItem])
  );

  let documents: SelectedDocument[] = [];
  let usedLegacyFallback = false;

  if (filtered.length === 0) {
    usedLegacyFallback = true;
    const scoped = (allTemplates ?? []).filter((t) => {
      const row = t as TemplateRow;
      if (row.legal_form_code && row.legal_form_code !== input.legalFormCode) {
        return false;
      }
      if (row.operation_code && row.operation_code !== input.operationCode) {
        return false;
      }
      if (
        row.operation_subtype_code &&
        row.operation_subtype_code !== subtype
      ) {
        return false;
      }
      return true;
    }) as TemplateListItem[];

    documents =
      scoped.length > 0
        ? legacyDocuments(scoped)
        : legacyDocuments((allTemplates ?? []) as TemplateListItem[]);
  } else {
    documents = filtered.map((m) =>
      mappingToDocument(m, templateById.get(m.template_id) ?? null)
    );
  }

  const required = documents.filter((d) => d.isRequired);
  const optional = documents.filter((d) => !d.isRequired);
  const missing = documents.filter((d) => d.status === "missing_template");

  const clauses = await loadClauseCatalog(admin, ctx);
  const availableClauses = listAvailableClauses(clauses);

  const allRules = await Promise.all(
    documents
      .filter((d) => d.template?.id)
      .map((d) => loadTemplateClauseRules(admin, d.template!.id))
  );
  const flatRules = allRules.flat();

  const clausesToInject = buildClauseVariablesFromCatalog(
    clauses,
    flatRules,
    ctx
  );

  const variablesRequired = [
    ...collectVariablesFromClauses(clauses),
    ...Object.keys(input.baseVariables ?? {}),
  ];

  return {
    legalFormCode: input.legalFormCode,
    legalFormLabel: getLegalFormLabel(input.legalFormCode),
    operationCode: input.operationCode,
    operationLabel: getOperationLabel(input.operationCode),
    operationSubtypeCode: subtype,
    required,
    optional,
    missing,
    allDocuments: documents,
    variablesRequired: [...new Set(variablesRequired)],
    availableClauses,
    clausesToInject,
    usedLegacyFallback,
  };
}

/** Libellés catalogue legacy (8 actes) pour compatibilité UI. */
export function getLegacyActLabels(): Record<string, string> {
  return Object.fromEntries(
    CREATION_ACT_DOCUMENTS.map((d) => [d.key, d.label])
  );
}

export function documentTypeLabelOrLegacy(type: string): string {
  return documentTypeLabels[type] ?? getLegacyActLabels()[type] ?? type;
}
