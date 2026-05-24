import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { findCatalogEntry } from "../catalog";
import { loadCatalogTypes, dbCategoryToCompliance } from "./catalog-db";
import { normalizeStatus } from "../engines/insights";
import { SUBCATEGORY_LABELS } from "../constants";
import type { ClientObligation, ComplianceCategory, ObligationStatus } from "../types";

export type FormalitiesFilters = {
  client_id?: string;
  category?: string;
  subcategory?: string;
  assigned_to?: string;
  status?: string;
  priority?: string;
  search?: string;
  late_only?: boolean;
  completed_only?: boolean;
  unassigned_only?: boolean;
  period?: "month" | "quarter" | "year" | "all";
  staff_scope?: string | null;
};

function isLate(dueDate: string | null | undefined, status: ObligationStatus): boolean {
  if (!dueDate) return false;
  if (["termine", "annule", "archive", "paye"].includes(status)) return false;
  return dueDate < new Date().toISOString().slice(0, 10);
}

function mapRow(
  row: Record<string, unknown>,
  catalogByCode: Record<string, { category: string; subcategory_code: string | null; label: string }>
): ClientObligation {
  const code = String(row.obligation_code ?? "");
  const dbCat = catalogByCode[code];
  const staticCat = findCatalogEntry(code);
  const cat = dbCat
    ? { category: dbCategoryToCompliance(dbCat.category), subcategory: dbCat.subcategory_code ?? "" }
    : staticCat
      ? { category: staticCat.category, subcategory: staticCat.subcategory }
      : { category: "fiscale" as ComplianceCategory, subcategory: "" };
  const sub = String(row.subcategory_code ?? cat.subcategory ?? "");
  const status = normalizeStatus(String(row.status));
  return {
    id: String(row.id),
    obligationCode: code,
    title: String(row.title ?? dbCat?.label ?? staticCat?.label ?? code),
    category: cat.category,
    subcategory: sub,
    subcategoryLabel: SUBCATEGORY_LABELS[sub] ?? sub,
    description: row.description as string | undefined,
    clientId: row.client_id as string | null,
    clientName: undefined,
    dueDate: String(row.due_date ?? ""),
    periodStart: row.period_start as string | null,
    periodEnd: row.period_end as string | null,
    fiscalPeriod: row.fiscal_period as string | undefined,
    frequency: row.frequency as string | undefined,
    status,
    priority: (row.priority as ClientObligation["priority"]) ?? "medium",
    riskLevel: (row.risk_level as ClientObligation["riskLevel"]) ?? "low",
    assignedTo: row.assigned_to as string | null,
    requiredDocuments: Array.isArray(row.required_documents)
      ? (row.required_documents as string[])
      : [],
    missingDocuments: [],
    notes: row.notes as string | undefined,
    source: row.source as string | undefined,
    timeSpentMinutes: Number(row.time_spent_minutes) || 0,
    costAmount: row.cost_amount != null ? Number(row.cost_amount) : null,
    billingStatus: row.billing_status as string | undefined,
    generatedDocuments: Array.isArray(row.generated_documents)
      ? (row.generated_documents as string[])
      : [],
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
    isLate: isLate(row.due_date as string, status),
  };
}

const SELECT =
  "id, obligation_code, title, subcategory_code, description, client_id, due_date, period_start, period_end, fiscal_period, frequency, status, priority, assigned_to, required_documents, notes, source, time_spent_minutes, cost_amount, billing_status, generated_documents, attachments, created_at, updated_at, clients(raison_sociale, name)";

export async function listFormalities(
  filters: FormalitiesFilters,
  limit = 300
): Promise<ClientObligation[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  const catalogRows = await loadCatalogTypes();
  const catalogByCode = Object.fromEntries(
    catalogRows.map((c) => [c.code, { category: c.category, subcategory_code: c.subcategory_code, label: c.label }])
  );
  let q = admin.from("obligations").select(SELECT).order("due_date", { ascending: true }).limit(limit);

  if (filters.staff_scope) q = q.eq("assigned_to", filters.staff_scope);
  else if (filters.assigned_to) q = q.eq("assigned_to", filters.assigned_to);
  if (filters.client_id) q = q.eq("client_id", filters.client_id);
  if (filters.subcategory) q = q.eq("subcategory_code", filters.subcategory);
  if (filters.status && filters.status !== "all") q = q.eq("status", filters.status);
  if (filters.priority) q = q.eq("priority", filters.priority);
  if (filters.unassigned_only) q = q.is("assigned_to", null);
  if (filters.completed_only) q = q.in("status", ["termine", "paye", "archive"]);

  const now = new Date();
  if (filters.period === "month") {
    const from = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    q = q.gte("due_date", from).lte("due_date", end.toISOString().slice(0, 10));
  } else if (filters.period === "quarter") {
    const qtr = Math.floor(now.getMonth() / 3);
    const from = new Date(now.getFullYear(), qtr * 3, 1);
    const end = new Date(now.getFullYear(), qtr * 3 + 3, 0);
    q = q.gte("due_date", from.toISOString().slice(0, 10)).lte("due_date", end.toISOString().slice(0, 10));
  } else if (filters.period === "year") {
    q = q.gte("due_date", `${now.getFullYear()}-01-01`).lte("due_date", `${now.getFullYear()}-12-31`);
  }

  const { data, error } = await q;
  if (error) {
    console.error("[listFormalities]", error.message);
    return [];
  }

  let rows = (data ?? []).map((row) => {
    const o = mapRow(row as Record<string, unknown>, catalogByCode);
    const c = row.clients as { raison_sociale?: string; name?: string } | null;
    o.clientName = c?.raison_sociale ?? c?.name;
    return o;
  });

  if (filters.category) rows = rows.filter((o) => o.category === filters.category);
  if (filters.late_only) rows = rows.filter((o) => o.isLate);
  if (filters.search?.trim()) {
    const s = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (o) =>
        o.title.toLowerCase().includes(s) ||
        (o.clientName?.toLowerCase().includes(s) ?? false) ||
        o.obligationCode.toLowerCase().includes(s)
    );
  }
  return rows;
}

export async function createFormality(
  payload: Record<string, unknown>
): Promise<{ id?: string; error?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("obligations")
    .insert({
      obligation_code: payload.obligation_code ?? "custom",
      title: payload.title,
      subcategory_code: payload.subcategory_code,
      description: payload.description,
      client_id: payload.client_id,
      assigned_to: payload.assigned_to,
      due_date: payload.due_date,
      period_start: payload.period_start,
      period_end: payload.period_end,
      fiscal_period: payload.fiscal_period,
      status: payload.status ?? "a_preparer",
      priority: payload.priority ?? "medium",
      required_documents: payload.required_documents ?? [],
      notes: payload.notes,
      source: payload.source ?? "manual",
      frequency: payload.frequency,
    })
    .select("id")
    .single();
  if (error) return { error: error.message };
  return { id: data?.id };
}

export async function updateFormality(
  id: string,
  payload: Record<string, unknown>
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("obligations").update(payload).eq("id", id);
  if (error) return { error: error.message };
  return {};
}

export async function deleteFormality(id: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("obligations").delete().eq("id", id);
  if (error) return { error: error.message };
  return {};
}

export async function loadLookups() {
  const admin = createAdminClient();
  const [staff, clients, categories] = await Promise.all([
    admin.from("staff_profiles").select("id, first_name, last_name").eq("is_active", true).order("last_name"),
    admin.from("clients").select("id, raison_sociale, name").order("raison_sociale").limit(300),
    admin.from("obligation_categories").select("code, label_fr").eq("is_active", true).order("sort_order"),
  ]);
  return {
    staff: (staff.data ?? []).map((s) => ({
      id: s.id,
      name: `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim(),
    })),
    clients: (clients.data ?? []).map((c) => ({
      id: c.id,
      name: (c.raison_sociale as string) ?? (c.name as string) ?? "Client",
    })),
    categories: categories.data ?? [],
  };
}

export function computeAnalytics(obligations: ClientObligation[]) {
  const byCategory: Record<string, number> = {};
  const byEmployee: Record<string, { count: number; late: number; minutes: number }> = {};
  let late = 0;
  let completed = 0;
  for (const o of obligations) {
    byCategory[o.category] = (byCategory[o.category] ?? 0) + 1;
    if (o.isLate) late += 1;
    if (["termine", "paye"].includes(o.status)) completed += 1;
    const key = o.assignedTo ?? "unassigned";
    if (!byEmployee[key]) byEmployee[key] = { count: 0, late: 0, minutes: 0 };
    byEmployee[key].count += 1;
    if (o.isLate) byEmployee[key].late += 1;
    byEmployee[key].minutes += o.timeSpentMinutes ?? 0;
  }
  return { byCategory, byEmployee, late, completed, total: obligations.length };
}
