import type { ModificationRequest } from "./types";

export const STORAGE_KEY = "ccme_modification_requests";
export const LAST_DOSSIER_KEY = "ccme_last_modification_dossier";

export function generateDossierRef(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, "0");
  return `CCME-MOD-${year}-${seq}`;
}

export function loadRequests(): ModificationRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ModificationRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRequest(request: ModificationRequest): void {
  const existing = loadRequests();
  existing.push(request);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  sessionStorage.setItem(LAST_DOSSIER_KEY, request.dossierRef);
}

export function updateRequest(
  ref: string,
  patch: Partial<ModificationRequest>
): void {
  const existing = loadRequests();
  const idx = existing.findIndex((r) => r.dossierRef === ref);
  if (idx === -1) return;
  existing[idx] = { ...existing[idx], ...patch };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
}

export function getLastDossierRef(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(LAST_DOSSIER_KEY);
}

export function findRequestByRef(ref: string): ModificationRequest | undefined {
  return loadRequests().find((r) => r.dossierRef === ref);
}
