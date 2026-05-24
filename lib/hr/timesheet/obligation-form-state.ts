import { parseTimesheetObligationId } from "./obligation-selection";
import { sanitizeUuidLinkId } from "./db-helpers";
import type { TimesheetObligationOption } from "./types";

export type TimesheetObligationCategory =
  | "fiscale"
  | "sociale"
  | "juridique"
  | "office_change"
  | "office_changes"
  | "administrative"
  | "autre"
  | "cabinet"
  | string;

export type TimesheetObligationSelection = {
  /** Valeur du select (UUID fiscal, composite cat:/obl:/cco:, ou legacy) */
  id: string | null;
  /** UUID obligation instance (table obligations) si applicable */
  obligationId: string | null;
  /** UUID obligations_fiscales si applicable */
  fiscalObligationId?: string | null;
  label: string;
  category: string;
  source: "client" | "catalog" | "fiscal" | "default";
  catalogCode?: string | null;
};

export const EMPTY_SELECTED_OBLIGATION: TimesheetObligationSelection = {
  id: null,
  obligationId: null,
  fiscalObligationId: null,
  label: "",
  category: "",
  source: "default",
  catalogCode: null,
};

export function selectionFromOption(opt: TimesheetObligationOption): TimesheetObligationSelection {
  const fiscalId = sanitizeUuidLinkId(opt.fiscalObligationId ?? opt.id);
  const isFiscalRow = opt.source === "fiscal" && fiscalId;
  return {
    id: opt.id,
    obligationId: opt.obligationId ?? null,
    fiscalObligationId: isFiscalRow ? fiscalId : opt.fiscalObligationId ?? null,
    label: opt.label,
    category: opt.category,
    source: opt.source,
    catalogCode: opt.catalogCode ?? null,
  };
}

export function selectionFromCompositeId(
  compositeId: string,
  flat?: TimesheetObligationOption[]
): TimesheetObligationSelection {
  if (!compositeId.trim()) return { ...EMPTY_SELECTED_OBLIGATION };
  const opt = flat?.find((o) => o.id === compositeId);
  if (opt) return selectionFromOption(opt);
  const parsed = parseTimesheetObligationId(compositeId);
  return {
    id: compositeId,
    obligationId: parsed.obligationId,
    label: parsed.obligationLabel ?? "",
    category: parsed.obligationCategory ?? "",
    source: parsed.catalogCode ? "catalog" : parsed.obligationId ? "client" : "default",
    catalogCode: parsed.catalogCode,
  };
}

/** Champs envoyés à l'API sessions / timesheets — jamais de cat:/cco: dans les colonnes uuid */
export function obligationFieldsForApi(sel: TimesheetObligationSelection) {
  const compositeId = sel.id?.trim() || null;
  const parsed = parseTimesheetObligationId(compositeId, {
    label: sel.label,
    category: sel.category,
    catalogCode: sel.catalogCode,
  });

  const fiscalObligationId = sanitizeUuidLinkId(
    sel.fiscalObligationId ??
      (compositeId && !compositeId.includes(":") ? compositeId : null)
  );
  const obligationUuid = sanitizeUuidLinkId(parsed.obligationId ?? sel.obligationId);

  return {
    ...(obligationUuid
      ? { obligation_id: obligationUuid, formality_id: obligationUuid }
      : {}),
    ...(fiscalObligationId ? { fiscal_obligation_id: fiscalObligationId } : {}),
    obligation_code: sel.catalogCode ?? parsed.catalogCode ?? null,
    obligation_label: sel.label?.trim() || null,
    obligation_category: sel.category?.trim() || null,
  };
}
