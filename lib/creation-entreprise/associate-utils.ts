import type { AssociateEntry, LegalFormSlug, ManagementEntry } from "./types";

export const IDENTITY_TYPES = ["CIN", "Passeport", "Carte de séjour"] as const;

export type IdentityType = (typeof IDENTITY_TYPES)[number];

export function getPersonFullName(
  person: Pick<AssociateEntry | ManagementEntry, "firstName" | "lastName">
): string {
  return [person.firstName, person.lastName].filter(Boolean).join(" ").trim();
}

export function associateRoleIsManager(role: string, slug: LegalFormSlug): boolean {
  const bySlug: Partial<Record<LegalFormSlug, string[]>> = {
    sarl: ["Associé et gérant"],
    "sarl-au": ["Associé unique également gérant"],
    sas: ["Associé et président"],
    sa: ["Actionnaire et administrateur"],
    snc: ["Associé gérant"],
    scs: ["Associé commandité"],
    "societe-civile": ["Associé gérant"],
    filiale: ["Représentant de la mère"],
    succursale: [],
    autre: [],
  };
  const explicit = bySlug[slug];
  if (explicit?.length) {
    return explicit.includes(role);
  }
  const lower = role.toLowerCase();
  return (
    lower.includes("gérant") ||
    lower.includes("gerant") ||
    lower.includes("président") ||
    lower.includes("president") ||
    lower.includes("administrateur") ||
    lower.includes("représentant")
  );
}

export function defaultManagerAssociateRole(slug: LegalFormSlug): string {
  const map: Partial<Record<LegalFormSlug, string>> = {
    sarl: "Associé et gérant",
    "sarl-au": "Associé unique également gérant",
    sas: "Associé et président",
    sa: "Actionnaire et administrateur",
    snc: "Associé gérant",
    scs: "Associé commandité",
    "societe-civile": "Associé gérant",
  };
  return map[slug] ?? "Associé et gérant";
}

export function hasManagerAmongAssociates(
  associates: AssociateEntry[],
  slug: LegalFormSlug
): boolean {
  return associates.some(
    (a) => a.isManager || associateRoleIsManager(a.role, slug)
  );
}

export function getExternalManagementRoles(allRoles: string[]): string[] {
  return allRoles.filter((r) => !r.toLowerCase().includes("associé"));
}

export function syncAssociateManagerFlags(
  associates: AssociateEntry[],
  slug: LegalFormSlug
): AssociateEntry[] {
  return associates.map((a) => ({
    ...a,
    isManager: associateRoleIsManager(a.role, slug),
  }));
}
