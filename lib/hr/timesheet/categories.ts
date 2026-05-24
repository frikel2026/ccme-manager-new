import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { TimesheetCategory } from "./types";

function mapCategory(row: Record<string, unknown>): TimesheetCategory {
  return {
    id: String(row.id),
    code: String(row.code),
    label: String(row.label),
    description: row.description as string | null,
    isProductive: Boolean(row.is_productive),
    isBillableDefault: Boolean(row.is_billable_default),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

const FALLBACK_CATEGORIES: TimesheetCategory[] = [
  { id: "fb-compta", code: "comptabilite", label: "Comptabilité", isProductive: true, isBillableDefault: true, isActive: true, sortOrder: 10 },
  { id: "fb-tva", code: "tva", label: "TVA", isProductive: true, isBillableDefault: true, isActive: true, sortOrder: 50 },
  { id: "fb-paie", code: "paie", label: "Paie", isProductive: true, isBillableDefault: true, isActive: true, sortOrder: 90 },
  { id: "fb-jur", code: "juridique", label: "Juridique", isProductive: true, isBillableDefault: true, isActive: true, sortOrder: 100 },
  { id: "fb-prod", code: "productive", label: "Productif", isProductive: true, isBillableDefault: true, isActive: true, sortOrder: 5 },
  { id: "fb-pause", code: "pause", label: "Pause", isProductive: false, isBillableDefault: false, isActive: true, sortOrder: 340 },
];

export async function loadTimesheetCategories(activeOnly = true): Promise<TimesheetCategory[]> {
  if (!isSupabaseAdminConfigured()) return FALLBACK_CATEGORIES;
  const admin = createAdminClient();
  let q = admin
    .from("timesheet_categories")
    .select("id, code, label, description, is_productive, is_billable_default, is_active, sort_order")
    .order("sort_order", { ascending: true });
  if (activeOnly) q = q.eq("is_active", true);
  const { data, error } = await q;
  if (error) {
    console.error("[loadTimesheetCategories]", error.message);
    return FALLBACK_CATEGORIES;
  }
  const mapped = (data ?? []).map((r) => mapCategory(r as Record<string, unknown>));
  return mapped.length > 0 ? mapped : FALLBACK_CATEGORIES;
}

export async function getCategoryByCode(code: string): Promise<TimesheetCategory | null> {
  const list = await loadTimesheetCategories(false);
  return list.find((c) => c.code === code) ?? null;
}

export async function upsertTimesheetCategory(input: {
  code: string;
  label: string;
  description?: string;
  isProductive: boolean;
  isBillableDefault: boolean;
  isActive?: boolean;
  sortOrder?: number;
}): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured()) return { ok: false, error: "Supabase non configuré" };
  const admin = createAdminClient();
  const { error } = await admin.from("timesheet_categories").upsert(
    {
      code: input.code,
      label: input.label,
      description: input.description,
      is_productive: input.isProductive,
      is_billable_default: input.isBillableDefault,
      is_active: input.isActive ?? true,
      sort_order: input.sortOrder ?? 0,
    },
    { onConflict: "organization_id,code" }
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
