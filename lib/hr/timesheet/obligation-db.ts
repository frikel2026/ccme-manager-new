import type { SupabaseClient } from "@supabase/supabase-js";
import { parseTimesheetObligationId } from "./obligation-selection";
import { sanitizeUuidLinkId } from "./db-helpers";

export type ResolvedObligationDbFields = {
  obligationId: string | null;
  fiscalObligationId: string | null;
  obligationCode: string | null;
  obligationLabel: string | null;
  obligationCategory: string | null;
};

/** Ne jamais écrire cat:/cco:/obl: dans une colonne uuid. */
export function resolveObligationForDb(input: {
  rawObligationId?: string | null;
  fiscalObligationId?: string | null;
  obligationCode?: string | null;
  obligationLabel?: string | null;
  obligationCategory?: string | null;
}): ResolvedObligationDbFields {
  const fiscalObligationId = sanitizeUuidLinkId(input.fiscalObligationId);
  if (fiscalObligationId) {
    return {
      obligationId: null,
      fiscalObligationId,
      obligationCode: input.obligationCode ?? null,
      obligationLabel: input.obligationLabel ?? null,
      obligationCategory: input.obligationCategory ?? null,
    };
  }

  const parsed = parseTimesheetObligationId(input.rawObligationId, {
    label: input.obligationLabel ?? undefined,
    category: input.obligationCategory ?? undefined,
    catalogCode: input.obligationCode ?? undefined,
  });

  return {
    obligationId: sanitizeUuidLinkId(parsed.obligationId),
    fiscalObligationId: null,
    obligationCode: parsed.catalogCode ?? input.obligationCode ?? null,
    obligationLabel: parsed.obligationLabel ?? input.obligationLabel ?? null,
    obligationCategory: parsed.obligationCategory ?? input.obligationCategory ?? null,
  };
}

/** Résout un code catalogue (ex. is_acompte) vers l'UUID obligations_fiscales. */
export async function lookupFiscalObligationIdByCode(
  admin: SupabaseClient,
  code: string,
  clientId?: number | string | null
): Promise<string | null> {
  if (clientId != null && clientId !== "") {
    const { data } = await admin
      .from("obligations_fiscales")
      .select("id")
      .eq("code", code)
      .eq("client_id", clientId)
      .maybeSingle();
    if (data?.id) return String(data.id);
  }

  const { data } = await admin
    .from("obligations_fiscales")
    .select("id")
    .eq("code", code)
    .is("client_id", null)
    .maybeSingle();

  return data?.id ? String(data.id) : null;
}
