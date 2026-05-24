import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("billing_expenses")
    .select("*")
    .order("issue_date", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, expenses: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();
  const ht = Number(body.amount_ht ?? 0);
  const vat = Number(body.vat_amount ?? ht * 0.2);
  const { data, error } = await ctx.admin
    .from("billing_expenses")
    .insert({
      supplier_name: body.supplier_name,
      expense_type: body.expense_type ?? "expense",
      issue_date: body.issue_date ?? new Date().toISOString().slice(0, 10),
      amount_ht: ht,
      vat_amount: vat,
      amount_ttc: Number(body.amount_ttc ?? ht + vat),
      vat_deductible: body.vat_deductible ?? true,
      payment_status: body.payment_status ?? "unpaid",
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id")
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/admin/facturation/achats-depenses");
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  const { error } = await ctx.admin.from("billing_expenses").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  revalidatePath("/admin/facturation/achats-depenses");
  return NextResponse.json({ ok: true });
}
