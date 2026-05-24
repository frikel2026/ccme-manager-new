import type { SupabaseClient } from "@supabase/supabase-js";

export type ClauseCatalogRow = {
  id: string;
  clause_code: string;
  clause_label: string;
  operation_code: string;
  operation_subtype_code: string | null;
  legal_form_code: string | null;
  clause_text: string;
  variables: unknown;
  conditions: Record<string, unknown>;
  is_active: boolean;
};

export type TemplateClauseRuleRow = {
  id: string;
  template_id: string;
  clause_code: string;
  placeholder: string;
  condition_key: string | null;
  condition_value: string | null;
  is_required: boolean;
};

export type ClauseSelectionContext = {
  legalFormCode: string;
  operationCode: string;
  operationSubtypeCode?: string | null;
  selectedClauseCodes?: string[];
  baseVariables?: Record<string, string>;
};

function normalizePlaceholder(placeholder: string): string {
  const trimmed = placeholder.trim();
  if (trimmed.startsWith("{{") && trimmed.endsWith("}}")) {
    return trimmed.slice(2, -2);
  }
  return trimmed;
}

function mergeVariablesIntoClauseText(
  text: string,
  variables: Record<string, string>
): string {
  let out = text;
  for (const [key, value] of Object.entries(variables)) {
    out = out.split(`{{${key}}}`).join(value ?? "");
  }
  return out;
}

function clauseMatchesContext(
  clause: ClauseCatalogRow,
  ctx: ClauseSelectionContext
): boolean {
  if (!clause.is_active) return false;
  if (clause.legal_form_code && clause.legal_form_code !== ctx.legalFormCode) {
    return false;
  }
  if (clause.operation_code !== ctx.operationCode) return false;
  if (
    clause.operation_subtype_code &&
    clause.operation_subtype_code !== (ctx.operationSubtypeCode ?? "")
  ) {
    return false;
  }
  return true;
}

function ruleConditionMet(
  rule: TemplateClauseRuleRow,
  ctx: ClauseSelectionContext
): boolean {
  if (!rule.condition_key) return true;
  const selected = new Set(ctx.selectedClauseCodes ?? []);
  if (rule.condition_key === "clause_selected") {
    return selected.has(rule.condition_value ?? rule.clause_code);
  }
  const base = ctx.baseVariables ?? {};
  return base[rule.condition_key] === (rule.condition_value ?? "");
}

/**
 * Variables à injecter dans le DOCX : clé = placeholder sans accolades, valeur = texte clause ou "".
 */
export function buildClauseVariablesFromCatalog(
  clauses: ClauseCatalogRow[],
  rules: TemplateClauseRuleRow[],
  ctx: ClauseSelectionContext
): Record<string, string> {
  const selected = new Set(ctx.selectedClauseCodes ?? []);
  const baseVars = ctx.baseVariables ?? {};
  const out: Record<string, string> = {};

  for (const rule of rules) {
    const key = normalizePlaceholder(rule.placeholder);
    out[key] = "";

    const clause = clauses.find((c) => c.clause_code === rule.clause_code);
    if (!clause || !clauseMatchesContext(clause, ctx)) {
      continue;
    }

    const autoInclude =
      rule.is_required ||
      selected.has(rule.clause_code) ||
      ruleConditionMet(rule, ctx);

    if (!autoInclude) {
      continue;
    }

    out[key] = mergeVariablesIntoClauseText(clause.clause_text, baseVars);
  }

  // Placeholders catalogue sans règle explicite
  for (const clause of clauses) {
    if (!clauseMatchesContext(clause, ctx)) continue;
    const key = `clause_${clause.clause_code}`;
    if (out[key] !== undefined && out[key] !== "") continue;
    if (!selected.has(clause.clause_code) && !clause.conditions?.auto) {
      out[key] = "";
      continue;
    }
    if (selected.has(clause.clause_code)) {
      out[key] = mergeVariablesIntoClauseText(clause.clause_text, baseVars);
    }
  }

  return out;
}

export async function loadClauseCatalog(
  admin: SupabaseClient,
  ctx: ClauseSelectionContext
): Promise<ClauseCatalogRow[]> {
  let query = admin
    .from("dynamic_clause_catalog")
    .select("*")
    .eq("is_active", true)
    .eq("operation_code", ctx.operationCode);

  const { data, error } = await query;
  if (error) {
    throw new Error(`Catalogue de clauses : ${error.message}`);
  }

  return (data ?? []).filter((row) =>
    clauseMatchesContext(row as ClauseCatalogRow, ctx)
  ) as ClauseCatalogRow[];
}

export async function loadTemplateClauseRules(
  admin: SupabaseClient,
  templateId: string
): Promise<TemplateClauseRuleRow[]> {
  const { data, error } = await admin
    .from("template_clause_rules")
    .select("*")
    .eq("template_id", templateId);

  if (error) {
    throw new Error(`Règles de clauses : ${error.message}`);
  }
  return (data ?? []) as TemplateClauseRuleRow[];
}

export async function buildClauseVariablesForTemplate(
  admin: SupabaseClient,
  templateId: string,
  ctx: ClauseSelectionContext
): Promise<Record<string, string>> {
  const [clauses, rules] = await Promise.all([
    loadClauseCatalog(admin, ctx),
    loadTemplateClauseRules(admin, templateId),
  ]);

  return buildClauseVariablesFromCatalog(clauses, rules, ctx);
}

export type AvailableClause = {
  clauseCode: string;
  clauseLabel: string;
  operationCode: string;
  operationSubtypeCode: string | null;
};

export function listAvailableClauses(
  clauses: ClauseCatalogRow[]
): AvailableClause[] {
  return clauses.map((c) => ({
    clauseCode: c.clause_code,
    clauseLabel: c.clause_label,
    operationCode: c.operation_code,
    operationSubtypeCode: c.operation_subtype_code,
  }));
}
