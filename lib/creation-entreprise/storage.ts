import type { CompanyCreationRequest } from "./types";

export const STORAGE_KEY = "ccme_company_creation_requests";
export const LAST_DOSSIER_KEY = "ccme_last_creation_dossier";

export type { CompanyCreationRequest } from "./types";

export function generateDossierRef(existingCount: number): string {
  const year = new Date().getFullYear();
  const seq = String(existingCount + 1).padStart(4, "0");
  return `CCME-${year}-${seq}`;
}

export function loadRequests(): CompanyCreationRequest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CompanyCreationRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRequest(request: CompanyCreationRequest): void {
  const existing = loadRequests();
  existing.push(request);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  sessionStorage.setItem(LAST_DOSSIER_KEY, request.dossierRef);
}

export function getLastDossierRef(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(LAST_DOSSIER_KEY);
}

export function findRequestByRef(ref: string): CompanyCreationRequest | undefined {
  return loadRequests().find((r) => r.dossierRef === ref);
}
