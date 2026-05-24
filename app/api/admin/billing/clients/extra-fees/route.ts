import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const status = searchParams.get("status");

  let query = ctx.admin.from("client_extra_fees").select("*, clients(id, raison_sociale, name)");

  if (clientId) query = query.eq("client_id", clientId);
  if (status) query = query.eq("invoice_status", status);

  const { data, error } = await query.order("fee_date", { ascending: false }).limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, fees: data || [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.client_id || !body.title || !body.amount_ht) {
    return NextResponse.json({ error: "client_id, title et amount_ht requis" }, { status: 400 });
  }

  const payload = {
    client_id: body.client_id,
    title: body.title,
    description: body.description || null,
    amount_ht: body.amount_ht,
    vat_rate: body.vat_rate ?? 20,
    fee_date: body.fee_date || new Date().toISOString().slice(0, 10),
    invoice_status: "not_invoiced",
    created_by: ctx.session.userId,
  };

  const { data, error } = await ctx.admin
    .from("client_extra_fees")
    .insert(payload)
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;
  updates.updated_at = new Date().toISOString();

  const { error } = await ctx.admin
    .from("client_extra_fees")
    .update(updates)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin
    .from("client_extra_fees")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
