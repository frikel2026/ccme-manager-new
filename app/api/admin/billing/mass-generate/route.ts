import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/admin/billing/mass-generate
 * 
 * Filters eligible clients for mass invoice generation.
 * Body: {
 *   period_type: "monthly" | "quarterly" | "annual",
 *   period_start: "YYYY-MM-DD",
 *   period_end: "YYYY-MM-DD",
 *   filters: {
 *     billing_frequency?, status?, city?, tax_regime?,
 *     assigned_accountant_id?, has_extra_fees?, has_annual_fees?,
 *     exclude_client_ids?
 *   }
 * }
 */
export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  const { period_type, period_start, period_end, filters = {} } = body;

  if (!period_type || !period_start || !period_end) {
    return NextResponse.json({ error: "period_type, period_start et period_end requis" }, { status: 400 });
  }

  let query = ctx.admin
    .from("client_billing_settings")
    .select("*, clients!inner(id, raison_sociale, name, ville, regime_fiscal, statut_client, assigned_accountant_id)")
    .eq("billing_status", "active")
    .eq("billing_frequency", period_type);

  if (filters.status) {
    query = query.eq("clients.statut_client", filters.status);
  }
  if (filters.city) {
    query = query.ilike("clients.ville", `%${filters.city}%`);
  }
  if (filters.tax_regime) {
    query = query.eq("clients.regime_fiscal", filters.tax_regime);
  }
  if (filters.assigned_accountant_id) {
    query = query.eq("clients.assigned_accountant_id", filters.assigned_accountant_id);
  }

  const { data: allSettings, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let eligible = allSettings || [];

  if (filters.exclude_client_ids && filters.exclude_client_ids.length > 0) {
    eligible = eligible.filter((s: { client_id: number }) => !filters.exclude_client_ids.includes(s.client_id));
  }

  if (filters.has_annual_fees) {
    eligible = eligible.filter((s: { annual_balance_sheet_fee_ht: number; annual_pv_fee_ht: number; annual_tax_package_fee_ht: number; annual_legal_followup_fee_ht: number; annual_other_fee_ht: number }) =>
      Number(s.annual_balance_sheet_fee_ht) > 0 ||
      Number(s.annual_pv_fee_ht) > 0 ||
      Number(s.annual_tax_package_fee_ht) > 0 ||
      Number(s.annual_legal_followup_fee_ht) > 0 ||
      Number(s.annual_other_fee_ht) > 0
    );
  }

  const { data: existingInvoices } = await ctx.admin
    .from("invoices")
    .select("client_id")
    .eq("billing_source", "recurring")
    .eq("billing_period_start", period_start)
    .eq("billing_period_end", period_end)
    .eq("is_recurring_invoice", true);

  const alreadyInvoiced = new Set((existingInvoices || []).map((i: { client_id: number }) => i.client_id));

  const clientsToInvoice = eligible.filter((s: { client_id: number }) => !alreadyInvoiced.has(s.client_id));
  const clientsAlreadyDone = eligible.filter((s: { client_id: number }) => alreadyInvoiced.has(s.client_id));

  let extraFeesMap: Record<number, number> = {};
  if (filters.has_extra_fees) {
    const clientIds = clientsToInvoice.map((s: { client_id: number }) => s.client_id);
    if (clientIds.length > 0) {
      const { data: fees } = await ctx.admin
        .from("client_extra_fees")
        .select("client_id")
        .in("client_id", clientIds)
        .eq("invoice_status", "not_invoiced");
      for (const f of fees || []) {
        extraFeesMap[f.client_id] = (extraFeesMap[f.client_id] || 0) + 1;
      }
      if (filters.has_extra_fees === "only") {
        // Only clients with pending extra fees
      }
    }
  }

  const result = clientsToInvoice.map((s: { client_id: number; monthly_fee_ht: number; billing_frequency: string; clients: { raison_sociale: string; name: string; ville: string } }) => ({
    client_id: s.client_id,
    client_name: s.clients?.raison_sociale || s.clients?.name || "",
    city: s.clients?.ville || "",
    monthly_fee_ht: s.monthly_fee_ht,
    billing_frequency: s.billing_frequency,
    extra_fees_pending: extraFeesMap[s.client_id] || 0,
  }));

  return NextResponse.json({
    ok: true,
    eligible_clients: result,
    summary: {
      total_eligible: result.length,
      total_already_invoiced: clientsAlreadyDone.length,
      total_filtered_out: (allSettings || []).length - eligible.length,
    },
  });
}
