import { createAdminClient } from "@/lib/supabase/admin";
import { mapDbCatalogRow, type DbCatalogType } from "./catalog-db";

export type CategoryRow = {
  code: string;
  label: string;
  label_fr: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
};

export type SubcategoryRow = {
  code: string;
  category_code: string;
  label: string;
  description?: string | null;
  sort_order: number;
  is_active: boolean;
};

export async function loadConfigBundle() {
  const admin = createAdminClient();
  const [cat, sub, catalog] = await Promise.all([
    admin.from("obligation_categories").select("*").order("sort_order"),
    admin.from("obligation_subcategories").select("*").order("sort_order"),
    admin
      .from("obligations_catalog")
      .select(
        "code, label, category, subcategory_code, periodicity, due_day, due_month, default_priority, is_active, description, filing_platform, applicable_client_types, applicable_legal_forms, required_documents_template, recurrence_rule"
      )
      .order("category")
      .order("label"),
  ]);
  return {
    categories: (cat.data ?? []) as CategoryRow[],
    subcategories: (sub.data ?? []) as SubcategoryRow[],
    catalog: (catalog.data ?? []).map((r) =>
      mapDbCatalogRow(r as Record<string, unknown>)
    ),
    errors: [cat.error, sub.error, catalog.error].filter(Boolean),
  };
}

export async function upsertCategory(row: Partial<CategoryRow> & { code: string }) {
  const admin = createAdminClient();
  const { error } = await admin.from("obligation_categories").upsert(
    {
      code: row.code,
      label: row.label ?? row.code,
      label_fr: row.label_fr ?? row.label ?? row.code,
      description: row.description ?? null,
      sort_order: row.sort_order ?? 0,
      is_active: row.is_active ?? true,
    },
    { onConflict: "code" }
  );
  return { error: error?.message };
}

export async function upsertSubcategory(row: Partial<SubcategoryRow> & { code: string; category_code: string }) {
  const admin = createAdminClient();
  const { error } = await admin.from("obligation_subcategories").upsert(
    {
      code: row.code,
      category_code: row.category_code,
      label: row.label ?? row.code,
      description: row.description ?? null,
      sort_order: row.sort_order ?? 0,
      is_active: row.is_active ?? true,
    },
    { onConflict: "code" }
  );
  return { error: error?.message };
}

export async function upsertCatalogType(
  row: Partial<DbCatalogType> & { code: string; label: string; category: string }
) {
  const admin = createAdminClient();
  const periodicity = row.periodicity ?? row.frequency ?? "one_off";
  const { error } = await admin.from("obligations_catalog").upsert(
    {
      code: row.code,
      label: row.label,
      category: row.category,
      subcategory_code: row.subcategory_code ?? null,
      periodicity,
      frequency: periodicity,
      due_day: row.due_day ?? null,
      due_month: row.due_month ?? null,
      default_priority: row.default_priority ?? "medium",
      is_active: row.is_active ?? true,
      description: row.description ?? null,
      filing_platform: row.filing_platform ?? null,
      applicable_client_types: row.applicable_client_types ?? [],
      applicable_legal_forms: row.applicable_legal_forms ?? [],
      required_documents_template: row.required_documents_template ?? [],
      recurrence_rule: row.recurrence_rule ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "code" }
  );
  return { error: error?.message };
}

export async function patchCatalogType(code: string, patch: Record<string, unknown>) {
  const admin = createAdminClient();
  const body: Record<string, unknown> = { ...patch, updated_at: new Date().toISOString() };
  if (patch.frequency && !patch.periodicity) {
    body.periodicity = patch.frequency;
  }
  if (patch.periodicity && !patch.frequency) {
    body.frequency = patch.periodicity;
  }
  const { error } = await admin.from("obligations_catalog").update(body).eq("code", code);
  return { error: error?.message };
}

export async function deleteCatalogType(code: string) {
  const admin = createAdminClient();
  const { count } = await admin
    .from("obligations")
    .select("id", { count: "exact", head: true })
    .eq("obligation_code", code);
  if ((count ?? 0) > 0) {
    return { error: "Ce type est utilisé par des obligations client et ne peut pas être supprimé." };
  }
  const { error } = await admin.from("obligations_catalog").delete().eq("code", code);
  return { error: error?.message };
}
