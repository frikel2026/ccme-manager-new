import { isLegalFormSlug } from "@/lib/creation-entreprise/legal-forms";
import type { GovernanceMode, LegalFormSlug } from "@/lib/creation-entreprise/types";
import { toLegalFormCode } from "@/lib/legal-erp/legal-form-map";

/** Résout le code forme juridique depuis slug URL ou code ERP. */
export function resolveLegalFormCode(
  raw: string,
  governanceMode?: GovernanceMode | ""
): string {
  if (!raw?.trim()) return "sarl";
  const value = raw.trim();
  if (value.includes("_") && !value.includes("-")) return value;
  const slug = value.replace(/_/g, "-");
  if (isLegalFormSlug(slug)) {
    return toLegalFormCode(slug as LegalFormSlug, governanceMode) || "sarl";
  }
  return value.replace(/-/g, "_");
}
