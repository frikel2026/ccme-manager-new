import type { GovernanceMode, LegalFormSlug } from "@/lib/creation-entreprise/types";
import type { LegalFormCode } from "@/lib/legal-erp/taxonomy";

/**
 * Convertit le slug du parcours création (URL/formulaire) en code taxonomie ERP.
 */
export function toLegalFormCode(
  slug: LegalFormSlug | "",
  governanceMode?: GovernanceMode | ""
): LegalFormCode | "" {
  if (!slug) return "";

  if (slug === "sa") {
    if (governanceMode === "directoire-surveillance") return "sa_diretoire";
    if (governanceMode === "conseil-administration") return "sa_ca";
    return "sa_ca";
  }

  return slug.replace(/-/g, "_") as LegalFormCode;
}

export function fromLegalFormCode(code: string): LegalFormSlug | null {
  const map: Record<string, LegalFormSlug> = {
    sarl: "sarl",
    sarl_au: "sarl-au",
    sas: "sas",
    sa_ca: "sa",
    sa_diretoire: "sa",
    snc: "snc",
    scs: "scs",
    societe_civile: "societe-civile",
    filiale: "filiale",
    succursale: "succursale",
    autre: "autre",
  };
  return map[code] ?? null;
}
