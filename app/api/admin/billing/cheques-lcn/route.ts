import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("billing_cheques_lcn")
    .select("*, clients(name)")
    .order("due_date", { ascending: true })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, cheques: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const { data, error } = await ctx.admin
    .from("billing_cheques_lcn")
    .insert({
      client_id: body.client_id ?? null,
      invoice_id: body.invoice_id ?? null,
      direction: body.direction ?? "incoming",
      instrument_type: body.instrument_type ?? "cheque",
      amount: Number(body.amount),
      due_date: body.due_date,
      bank: body.bank ?? null,
      reference: body.reference ?? null,
      status: body.status ?? "pending",
      notes: body.notes ?? null,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/admin/facturation/cheques-lcn");
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;
  const { error } = await ctx.admin.from("billing_cheques_lcn").update(updates).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/admin/facturation/cheques-lcn");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin.from("billing_cheques_lcn").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/admin/facturation/cheques-lcn");
  return NextResponse.json({ ok: true });
}
