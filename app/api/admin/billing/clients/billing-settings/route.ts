import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");

  if (clientId) {
    const { data, error } = await ctx.admin
      .from("client_billing_settings")
      .select("*")
      .eq("client_id", clientId)
      .single();
    if (error && error.code !== "PGRST116") {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true, settings: data || null });
  }

  const { data, error } = await ctx.admin
    .from("client_billing_settings")
    .select("*, clients(id, raison_sociale, name)")
    .eq("billing_status", "active")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, settings: data || [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();

  if (!body.client_id) {
    return NextResponse.json({ error: "client_id requis" }, { status: 400 });
  }

  const payload = {
    client_id: body.client_id,
    monthly_fee_ht: body.monthly_fee_ht ?? 0,
    billing_frequency: body.billing_frequency || "monthly",
    vat_rate: body.vat_rate ?? 20,
    apply_vat: body.apply_vat ?? true,
    invoice_generation_day: body.invoice_generation_day ?? 1,
    payment_terms_days: body.payment_terms_days ?? 30,
    billing_start_date: body.billing_start_date || null,
    billing_end_date: body.billing_end_date || null,
    billing_status: body.billing_status || "active",
    annual_balance_sheet_fee_ht: body.annual_balance_sheet_fee_ht ?? 0,
    annual_pv_fee_ht: body.annual_pv_fee_ht ?? 0,
    annual_tax_package_fee_ht: body.annual_tax_package_fee_ht ?? 0,
    annual_legal_followup_fee_ht: body.annual_legal_followup_fee_ht ?? 0,
    annual_other_fee_ht: body.annual_other_fee_ht ?? 0,
    annual_other_fee_description: body.annual_other_fee_description || null,
    default_payment_method: body.default_payment_method || "bank_transfer",
    notes: body.notes || null,
    created_by: ctx.session.userId,
  };

  const { data, error } = await ctx.admin
    .from("client_billing_settings")
    .upsert(payload, { onConflict: "client_id" })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await ctx.admin
    .from("clients")
    .update({
      has_active_billing: payload.billing_status === "active",
      billing_frequency: payload.billing_frequency,
      billing_status: payload.billing_status,
      honoraires_mensuels: payload.monthly_fee_ht,
      updated_at: new Date().toISOString(),
    })
    .eq("id", body.client_id);

  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const { id, ...updates } = body;
  updates.updated_at = new Date().toISOString();

  const { error } = await ctx.admin
    .from("client_billing_settings")
    .update(updates)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.client_id) {
    await ctx.admin
      .from("clients")
      .update({
        has_active_billing: updates.billing_status === "active",
        billing_frequency: updates.billing_frequency,
        billing_status: updates.billing_status,
        honoraires_mensuels: updates.monthly_fee_ht,
        updated_at: new Date().toISOString(),
      })
      .eq("id", body.client_id);
  }

  return NextResponse.json({ ok: true });
}
