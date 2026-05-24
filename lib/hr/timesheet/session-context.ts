import { parseClientIdForDb, sanitizeTimesheetLinkId } from "./db-helpers";
import { parseTimesheetObligationId } from "./obligation-selection";
import { findObligationOption } from "./obligation-catalog";
import type { TimesheetObligationOption } from "./types";

function resolveObligationFields(
  rawId: string | null | undefined,
  flatOptions?: TimesheetObligationOption[]
) {
  const opt = rawId && flatOptions ? findObligationOption(flatOptions, rawId) : undefined;
  const parsed = parseTimesheetObligationId(rawId, {
    label: opt?.label,
    category: opt?.category,
    catalogCode: opt?.catalogCode,
  });
  if (opt?.catalogCode && !parsed.catalogCode) parsed.catalogCode = opt.catalogCode;
  if (opt?.obligationId && !parsed.obligationId) {
    parsed.obligationId = opt.obligationId;
    parsed.formalityId = opt.obligationId;
  }
  return parsed;
}

/** Contexte formulaire → colonnes timesheet_sessions */
export function sessionFieldsFromBody(
  body: Record<string, unknown>,
  obligationOptions?: TimesheetObligationOption[]
) {
  const categoryCode = (body.category_code as string) ?? "comptabilite";
  const rawObl = (body.obligation_id ?? body.formality_id) as string | null | undefined;
  const obl = resolveObligationFields(rawObl, obligationOptions);
  const isBillable = body.is_billable ?? body.billable ?? true;

  const obligationLabel =
    (typeof body.obligation_label === "string" ? body.obligation_label.trim() : "") ||
    obl.obligationLabel ||
    null;
  const obligationCategory =
    (typeof body.obligation_category === "string" ? body.obligation_category.trim() : "") ||
    obl.obligationCategory ||
    null;

  return {
    client_id: parseClientIdForDb(body.client_id as string | number | null | undefined),
    dossier_id: sanitizeTimesheetLinkId(body.dossier_id as string),
    obligation_id: sanitizeTimesheetLinkId(obl.obligationId),
    formality_id: sanitizeTimesheetLinkId(obl.formalityId),
    obligation_code:
      (typeof body.obligation_code === "string" ? body.obligation_code : null) ?? obl.catalogCode,
    obligation_label: obligationLabel,
    obligation_category: obligationCategory,
    mission_id: sanitizeTimesheetLinkId(body.mission_id as string),
    task_id: sanitizeTimesheetLinkId(body.task_id as string),
    category_code: categoryCode,
    subcategory: (body.subcategory as string) || null,
    description: (body.description as string) || null,
    billable: Boolean(isBillable),
    billing_status:
      (body.billing_status as string) ??
      (isBillable ? "non_facture" : "non_facturable"),
  };
}

export function mergeSessionWithBody(
  existing: Record<string, unknown>,
  body: Record<string, unknown>,
  obligationOptions?: TimesheetObligationOption[]
) {
  const fromBody = sessionFieldsFromBody(body, obligationOptions);
  return {
    client_id: fromBody.client_id ?? existing.client_id,
    dossier_id: fromBody.dossier_id ?? existing.dossier_id,
    obligation_id: fromBody.obligation_id ?? existing.obligation_id,
    formality_id: fromBody.formality_id ?? existing.formality_id,
    obligation_code: fromBody.obligation_code ?? existing.obligation_code,
    obligation_label: fromBody.obligation_label ?? existing.obligation_label,
    obligation_category: fromBody.obligation_category ?? existing.obligation_category,
    mission_id: fromBody.mission_id ?? existing.mission_id,
    task_id: fromBody.task_id ?? existing.task_id,
    category_code: fromBody.category_code ?? existing.category_code,
    subcategory: fromBody.subcategory ?? existing.subcategory,
    description: fromBody.description ?? existing.description,
    billable: fromBody.billable ?? existing.billable,
    billing_status: fromBody.billing_status ?? existing.billing_status,
  };
}
