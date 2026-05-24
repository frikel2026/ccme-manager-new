/**
 * Sélection de modèle DOCX pour un document de modification.
 *
 * Ordre de priorité :
 * 1) legal_form_code + modification_code + modification_subtype_code + document_type
 * 2) legal_form_code + modification_code                             + document_type
 * 3)                   modification_code + modification_subtype_code + document_type
 * 4)                   modification_code                             + document_type
 * 5) modification mixte (document_type = pv_mixed_modification, etc.)
 * 6) n'importe quel template actif pour ce document_type
 *    (uniquement si marqué via operation_code générique)
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChecklistItem, ModificationInput, TemplateMatch } from "./types";

export async function resolveTemplates(
  supabase: SupabaseClient,
  organizationId: string,
  legalFormCode: string,
  modifications: ModificationInput[],
  items: ChecklistItem[]
): Promise<ChecklistItem[]> {
  const primaryMod = modifications[0];
  if (!primaryMod) return items;

  return Promise.all(
    items.map(async (item) => {
      const template = await findBestTemplate(
        supabase,
        organizationId,
        legalFormCode,
        modifications,
        item.documentType,
        item.sourceModifications
      );

      if (template) {
        return {
          ...item,
          templateId: template.id,
          templateFileName: template.file_name,
          templateStatus: "found" as const,
        };
      }
      return item;
    })
  );
}

async function findBestTemplate(
  supabase: SupabaseClient,
  organizationId: string,
  legalFormCode: string,
  modifications: ModificationInput[],
  documentType: string,
  sourceModifications: string[]
): Promise<TemplateMatch | null> {
  // Tenter les priorités 1-4 pour chaque modification source
  for (const modCode of sourceModifications) {
    const mod = modifications.find((m) => m.code === modCode);
    const subtypeCode = mod?.subtypeCode ?? null;

    // P1 : exact légal + code + sous-type
    if (legalFormCode && subtypeCode) {
      const t = await queryTemplate(supabase, organizationId, {
        legal_form_code: legalFormCode,
        modification_code: modCode,
        modification_subtype_code: subtypeCode,
        document_type: documentType,
      });
      if (t) return t;
    }

    // P2 : légal + code (sans sous-type)
    if (legalFormCode) {
      const t = await queryTemplate(supabase, organizationId, {
        legal_form_code: legalFormCode,
        modification_code: modCode,
        modification_subtype_code: null,
        document_type: documentType,
      });
      if (t) return t;
    }

    // P3 : code + sous-type (sans forme)
    if (subtypeCode) {
      const t = await queryTemplate(supabase, organizationId, {
        legal_form_code: null,
        modification_code: modCode,
        modification_subtype_code: subtypeCode,
        document_type: documentType,
      });
      if (t) return t;
    }

    // P4 : code seul
    {
      const t = await queryTemplate(supabase, organizationId, {
        legal_form_code: null,
        modification_code: modCode,
        modification_subtype_code: null,
        document_type: documentType,
      });
      if (t) return t;
    }
  }

  // P5/P6 : chercher par document_type uniquement (via operation_code ou modification_code)
  const { data } = await supabase
    .from("document_template_mappings")
    .select("template_id, document_templates!inner(id, file_name, file_data)")
    .eq("document_type", documentType)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (data?.document_templates) {
    const dt = (data.document_templates as unknown) as { id: string; file_name: string; file_data: unknown };
    return { id: dt.id, file_name: dt.file_name, file_data: dt.file_data, priority: 6 };
  }

  return null;
}

async function queryTemplate(
  supabase: SupabaseClient,
  _organizationId: string,
  filters: {
    legal_form_code: string | null;
    modification_code: string;
    modification_subtype_code: string | null;
    document_type: string;
  }
): Promise<TemplateMatch | null> {
  let q = supabase
    .from("document_template_mappings")
    .select("template_id, document_templates!inner(id, file_name, file_data)")
    .eq("modification_code", filters.modification_code)
    .eq("document_type", filters.document_type)
    .eq("is_active", true);

  if (filters.legal_form_code) {
    q = q.eq("legal_form_code", filters.legal_form_code);
  } else {
    q = q.is("legal_form_code", null);
  }

  if (filters.modification_subtype_code) {
    q = q.eq("modification_subtype_code", filters.modification_subtype_code);
  } else {
    q = q.is("modification_subtype_code", null);
  }

  const { data } = await q.limit(1).maybeSingle();
  if (!data?.document_templates) return null;
  const dt = (data.document_templates as unknown) as { id: string; file_name: string; file_data: unknown };
  return { id: dt.id, file_name: dt.file_name, file_data: dt.file_data, priority: 1 };
}

/** Charge les clauses disponibles pour un ensemble de modifications. */
export async function loadAvailableClauses(
  supabase: SupabaseClient,
  modifications: ModificationInput[],
  legalFormCode: string
) {
  const codes = modifications.map((m) => m.code);
  if (codes.length === 0) return [];

  const { data } = await supabase
    .from("dynamic_clause_catalog")
    .select(
      "clause_code, clause_label, modification_code, modification_subtype_code, document_type, clause_text, variables"
    )
    .in("modification_code", codes)
    .eq("is_active", true)
    .or(`legal_form_code.is.null,legal_form_code.eq.${legalFormCode}`);

  return (data ?? []).map((c: Record<string, unknown>) => ({
    clauseCode: c.clause_code as string,
    clauseLabel: c.clause_label as string,
    modificationCode: c.modification_code as string,
    modificationSubtypeCode: (c.modification_subtype_code as string | null) ?? null,
    documentType: (c.document_type as string | null) ?? null,
    clauseText: c.clause_text as string,
    variables: Array.isArray(c.variables) ? (c.variables as string[]) : [],
  }));
}
