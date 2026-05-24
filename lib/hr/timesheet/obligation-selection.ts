/** Préfixes d’identifiants pour le select Obligation / Formalité */
export const OBL_ID_PREFIX = {
  instance: "obl:",
  clientConfig: "cco:",
  catalog: "cat:",
} as const;

export type ParsedObligationSelection = {
  obligationId: string | null;
  formalityId: string | null;
  catalogCode: string | null;
  obligationLabel: string | null;
  obligationCategory: string | null;
  clientObligationId: string | null;
};

export function parseTimesheetObligationId(
  raw: string | null | undefined,
  meta?: { label?: string; category?: string; catalogCode?: string | null }
): ParsedObligationSelection {
  const empty: ParsedObligationSelection = {
    obligationId: null,
    formalityId: null,
    catalogCode: null,
    obligationLabel: null,
    obligationCategory: null,
    clientObligationId: null,
  };
  if (!raw?.trim()) return empty;

  const id = raw.trim();
  if (id.startsWith(OBL_ID_PREFIX.instance)) {
    const uuid = id.slice(OBL_ID_PREFIX.instance.length);
    return {
      ...empty,
      obligationId: uuid,
      formalityId: uuid,
      obligationLabel: meta?.label ?? null,
      obligationCategory: meta?.category ?? null,
    };
  }
  if (id.startsWith(OBL_ID_PREFIX.clientConfig)) {
    const ccoId = id.slice(OBL_ID_PREFIX.clientConfig.length);
    return {
      ...empty,
      clientObligationId: ccoId,
      catalogCode: meta?.catalogCode ?? null,
      obligationLabel: meta?.label ?? null,
      obligationCategory: meta?.category ?? null,
    };
  }
  if (id.startsWith(OBL_ID_PREFIX.catalog)) {
    const code = id.slice(OBL_ID_PREFIX.catalog.length);
    return {
      ...empty,
      catalogCode: code,
      obligationLabel: meta?.label ?? null,
      obligationCategory: meta?.category ?? null,
    };
  }
  if (/^[0-9a-f-]{36}$/i.test(id)) {
    return { ...empty, obligationId: id, formalityId: id };
  }
  return empty;
}
