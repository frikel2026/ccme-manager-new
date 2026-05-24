import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { ComplianceCategory } from "../types";
import { findCatalogEntry as findStaticCatalogEntry } from "../catalog";

/** Row DB obligations_catalog (= obligation_catalogue_types) */
export type DbCatalogType = {
  code: string;
  label: string;
  category: string;
  subcategory_code: string | null;
  periodicity: string | null;
  frequency: string | null;
  due_day: number | null;
  due_month: number | null;
  default_priority: string | null;
  is_active: boolean;
  description: string | null;
  filing_platform: string | null;
  applicable_client_types: string[] | null;
  applicable_legal_forms: string[] | null;
  required_documents_template: unknown;
  recurrence_rule: string | null;
};

export function mapDbCatalogRow(row: Record<string, unknown>): DbCatalogType {
  const periodicity = (row.periodicity ?? row.frequency) as string | null;
  return {
    code: String(row.code),
    label: String(row.label),
    category: String(row.category),
    subcategory_code: (row.subcategory_code as string) ?? null,
    periodicity,
    frequency: periodicity,
    due_day: row.due_day != null ? Number(row.due_day) : null,
    due_month: row.due_month != null ? Number(row.due_month) : null,
    default_priority: (row.default_priority as string) ?? "medium",
    is_active: row.is_active !== false,
    description: (row.description as string) ?? null,
    filing_platform: (row.filing_platform as string) ?? null,
    applicable_client_types: Array.isArray(row.applicable_client_types)
      ? (row.applicable_client_types as string[])
      : null,
    applicable_legal_forms: Array.isArray(row.applicable_legal_forms)
      ? (row.applicable_legal_forms as string[])
      : null,
    required_documents_template: row.required_documents_template ?? [],
    recurrence_rule: (row.recurrence_rule as string) ?? null,
  };
}

export async function loadCatalogTypes(opts?: {
  activeOnly?: boolean;
  category?: string;
}): Promise<DbCatalogType[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  let q = admin
    .from("obligations_catalog")
    .select(
      "code, label, category, subcategory_code, periodicity, due_day, due_month, default_priority, is_active, description, filing_platform, applicable_client_types, applicable_legal_forms, required_documents_template, recurrence_rule"
    )
    .order("category")
    .order("label");

  if (opts?.activeOnly) q = q.eq("is_active", true);
  if (opts?.category) q = q.eq("category", opts.category);

  const { data, error } = await q;
  if (error) {
    console.error("[loadCatalogTypes]", error.message);
    return [];
  }
  return (data ?? []).map((r) => mapDbCatalogRow(r as Record<string, unknown>));
}

export async function findCatalogType(code: string): Promise<DbCatalogType | undefined> {
  const rows = await loadCatalogTypes();
  const hit = rows.find((r) => r.code === code);
  if (hit) return hit;
  const staticEntry = findStaticCatalogEntry(code);
  if (!staticEntry) return undefined;
  return {
    code: staticEntry.code,
    label: staticEntry.label,
    category: staticEntry.category,
    subcategory_code: staticEntry.subcategory,
    periodicity: staticEntry.frequency,
    frequency: staticEntry.frequency,
    due_day: staticEntry.dueDay ?? null,
    due_month: null,
    default_priority: "medium",
    is_active: true,
    description: staticEntry.description ?? null,
    filing_platform: staticEntry.filingPlatform ?? null,
    applicable_client_types: null,
    applicable_legal_forms: null,
    required_documents_template: [],
    recurrence_rule: null,
  };
}

export async function isCatalogTypeInUse(code: string): Promise<boolean> {
  if (!isSupabaseAdminConfigured()) return false;
  const admin = createAdminClient();
  const { count } = await admin
    .from("obligations")
    .select("id", { count: "exact", head: true })
    .eq("obligation_code", code);
  return (count ?? 0) > 0;
}

export function dbCategoryToCompliance(cat: string): ComplianceCategory {
  const allowed = [
    "fiscale",
    "sociale",
    "juridique",
    "comptable",
    "administrative",
    "locale",
    "office_changes",
    "cabinet",
  ] as const;
  if (allowed.includes(cat as ComplianceCategory)) return cat as ComplianceCategory;
  return "cabinet";
}
