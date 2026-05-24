import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { findCatalogEntry } from "./catalog";
import { computeDashboardStats, generateComplianceInsights, normalizeStatus } from "./engines/insights";
import {
  MOCK_CHART_BY_CATEGORY,
  MOCK_CHART_DUE,
  MOCK_COMPLIANCE_INSIGHTS,
  MOCK_COMPLIANCE_OBLIGATIONS,
  MOCK_DASHBOARD_STATS,
} from "./mock-data";
import type { ClientObligation, ComplianceCategory } from "./types";
import { SUBCATEGORY_LABELS } from "./constants";

export type ComplianceDataSource = "supabase" | "mock";

function mapRow(row: Record<string, unknown>): ClientObligation {
  const code = String(row.obligation_code ?? "");
  const cat = findCatalogEntry(code);
  const sub = String(row.subcategory_code ?? cat?.subcategory ?? "");
  return {
    id: String(row.id),
    obligationCode: code,
    title: String(row.title ?? cat?.label ?? code),
    category: (cat?.category ?? "fiscale") as ComplianceCategory,
    subcategory: sub,
    subcategoryLabel: SUBCATEGORY_LABELS[sub],
    description: row.description as string | undefined,
    legalBasis: row.legal_basis as string | undefined,
    clientId: row.client_id as string | null,
    clientName: undefined,
    dueDate: String(row.due_date),
    periodStart: row.period_start as string | null,
    periodEnd: row.period_end as string | null,
    fiscalPeriod: row.fiscal_period as string | undefined,
    frequency: row.frequency as string | undefined,
    status: normalizeStatus(String(row.status)),
    filingStatus: row.filing_status as string | undefined,
    paymentStatus: row.payment_status as string | undefined,
    priority: (row.priority as ClientObligation["priority"]) ?? "medium",
    riskLevel: (row.risk_level as ClientObligation["riskLevel"]) ?? "medium",
    penaltyEstimate: row.penalty_estimate != null ? Number(row.penalty_estimate) : undefined,
    amount: row.amount != null ? Number(row.amount) : undefined,
    assignedTo: row.assigned_to as string | null,
    filingPlatform: row.filing_platform as string | undefined,
    requiredDocuments: Array.isArray(row.required_documents) ? (row.required_documents as string[]) : [],
    missingDocuments: Array.isArray(row.missing_documents) ? (row.missing_documents as string[]) : [],
    reference: row.reference as string | undefined,
    notes: row.notes as string | undefined,
    createdAt: row.created_at as string | undefined,
    updatedAt: row.updated_at as string | undefined,
  };
}

export async function loadComplianceObligations(filters?: {
  category?: string;
  subcategory?: string;
  status?: string;
  limit?: number;
}): Promise<{ source: ComplianceDataSource; obligations: ClientObligation[] }> {
  if (!isSupabaseAdminConfigured()) {
    let list = [...MOCK_COMPLIANCE_OBLIGATIONS];
    if (filters?.category) list = list.filter((o) => o.category === filters.category);
    if (filters?.subcategory) list = list.filter((o) => o.subcategory === filters.subcategory);
    if (filters?.status) list = list.filter((o) => o.status === filters.status);
    return { source: "mock", obligations: list };
  }

  const admin = createAdminClient();
  let q = admin
    .from("obligations")
    .select(
      "id, obligation_code, title, subcategory_code, description, legal_basis, client_id, due_date, period_start, period_end, fiscal_period, frequency, status, filing_status, payment_status, priority, risk_level, penalty_estimate, amount, assigned_to, filing_platform, required_documents, missing_documents, reference, notes, created_at, updated_at, clients(name)"
    )
    .order("due_date", { ascending: true })
    .limit(filters?.limit ?? 200);

  if (filters?.subcategory) q = q.eq("subcategory_code", filters.subcategory);

  const { data, error } = await q;

  if (error || !data?.length) {
    return { source: "mock", obligations: MOCK_COMPLIANCE_OBLIGATIONS };
  }

  let obligations = data.map((row) => {
    const o = mapRow(row as Record<string, unknown>);
    const client = row.clients as { name?: string } | null;
    if (client?.name) o.clientName = client.name;
    return o;
  });

  if (filters?.category) {
    obligations = obligations.filter((o) => o.category === filters.category);
  }
  if (filters?.status) {
    obligations = obligations.filter((o) => o.status === filters.status);
  }

  return { source: "supabase", obligations };
}

export async function loadComplianceDashboard() {
  const { obligations, source } = await loadComplianceObligations({ limit: 500 });
  const stats = computeDashboardStats(obligations);
  const insights = generateComplianceInsights(obligations, stats);

  return {
    source,
    stats: source === "mock" ? MOCK_DASHBOARD_STATS : stats,
    insights: source === "mock" && insights.length === 0 ? MOCK_COMPLIANCE_INSIGHTS : insights,
    chartDue: MOCK_CHART_DUE,
    chartByCategory: MOCK_CHART_BY_CATEGORY,
    obligations: obligations.slice(0, 10),
  };
}

export async function loadObligationById(id: string) {
  const { obligations } = await loadComplianceObligations();
  const found = obligations.find((o) => o.id === id);
  if (found) return { source: "mock" as const, obligation: found };

  if (!isSupabaseAdminConfigured()) return null;

  const admin = createAdminClient();
  const { data } = await admin.from("obligations").select("*").eq("id", id).maybeSingle();
  if (!data) return null;
  return { source: "supabase" as const, obligation: mapRow(data as Record<string, unknown>) };
}
