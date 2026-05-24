import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("billing_payments")
    .select("*, clients(name), invoices(number, total, paid_amount, status)")
    .order("payment_date", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, payments: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const amount = Number(body.amount);
  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
  }

  const { data, error } = await ctx.admin
    .from("billing_payments")
    .insert({
      client_id: body.client_id ?? null,
      invoice_id: body.invoice_id ?? null,
      amount,
      payment_date: body.payment_date ?? new Date().toISOString().slice(0, 10),
      method: body.method ?? "bank_transfer",
      reference: body.reference ?? null,
      status: body.status ?? "completed",
      notes: body.notes ?? null,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.invoice_id) {
    await updateInvoiceBalance(ctx.admin, body.invoice_id);
  }

  revalidatePath("/admin/facturation/paiements");
  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;

  const { data: existing } = await ctx.admin
    .from("billing_payments")
    .select("invoice_id")
    .eq("id", id)
    .single();

  const { error } = await ctx.admin.from("billing_payments").update(updates).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const invoiceId = updates.invoice_id ?? existing?.invoice_id;
  if (invoiceId) {
    await updateInvoiceBalance(ctx.admin, invoiceId);
  }
  if (existing?.invoice_id && existing.invoice_id !== invoiceId) {
    await updateInvoiceBalance(ctx.admin, existing.invoice_id);
  }

  revalidatePath("/admin/facturation/paiements");
  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { data: payment } = await ctx.admin
    .from("billing_payments")
    .select("invoice_id")
    .eq("id", id)
    .single();

  const { error } = await ctx.admin.from("billing_payments").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (payment?.invoice_id) {
    await updateInvoiceBalance(ctx.admin, payment.invoice_id);
  }

  revalidatePath("/admin/facturation/paiements");
  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

async function updateInvoiceBalance(
  admin: ReturnType<typeof import("@/lib/supabase/admin").createAdminClient>,
  invoiceId: string
) {
  const { data: payments } = await admin
    .from("billing_payments")
    .select("amount")
    .eq("invoice_id", invoiceId)
    .eq("status", "completed");

  const totalPaid = (payments ?? []).reduce((s, p) => s + Number(p.amount), 0);

  const { data: invoice } = await admin
    .from("invoices")
    .select("total, status")
    .eq("id", invoiceId)
    .single();

  if (!invoice) return;

  const invoiceTotal = Number(invoice.total);
  let newStatus = invoice.status;

  if (invoice.status !== "cancelled") {
    if (totalPaid >= invoiceTotal) {
      newStatus = "paid";
    } else if (totalPaid > 0) {
      newStatus = "partially_paid";
    } else if (invoice.status === "paid" || invoice.status === "partially_paid") {
      newStatus = "sent";
    }
  }

  await admin
    .from("invoices")
    .update({ paid_amount: totalPaid, status: newStatus })
    .eq("id", invoiceId);
}
