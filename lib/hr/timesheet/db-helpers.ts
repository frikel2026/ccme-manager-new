/** clients.id en production = bigint ; certains environnements = uuid */
export function parseClientIdForDb(
  clientId: string | number | null | undefined
): number | string | null {
  if (clientId == null || clientId === "") return null;
  if (typeof clientId === "number" && Number.isFinite(clientId)) return clientId;
  const trimmed = String(clientId).trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

export function clientIdAsString(clientId: string | number | null | undefined): string | null {
  if (clientId == null || clientId === "") return null;
  return String(clientId);
}

/** IDs catalogue std-* → null (pas de FK en base) */
export function sanitizeTimesheetLinkId(id?: string | null): string | null {
  if (!id || id.trim() === "") return null;
  const trimmed = id.trim();
  if (trimmed.startsWith("std-")) return null;
  if (trimmed.startsWith("cat:") || trimmed.startsWith("cco:") || trimmed.startsWith("obl:")) {
    return null;
  }
  return sanitizeUuidLinkId(trimmed);
}

/** Uniquement un UUID valide — pour obligation_id, fiscal_obligation_id, etc. */
export function sanitizeUuidLinkId(id?: string | null): string | null {
  if (!id?.trim()) return null;
  const t = id.trim();
  if (/^[0-9a-f-]{36}$/i.test(t)) return t;
  return null;
}
