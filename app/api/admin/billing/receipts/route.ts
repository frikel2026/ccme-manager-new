import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const invoiceId = searchParams.get("invoice_id");

  let query = ctx.admin
    .from("payment_receipts")
    .select("*, clients(name, raison_sociale), invoices(number, total)")
    .order("payment_date", { ascending: false })
    .limit(200);

  if (invoiceId) {
    query = query.eq("invoice_id", invoiceId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, receipts: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const amount = Number(body.amount_paid);
  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Montant invalide" }, { status: 400 });
  }

  // Auto-generate receipt number
  const receiptNumber = await generateReceiptNumber(ctx.admin);

  // Get invoice details for remaining calculation
  let remaining = 0;
  if (body.invoice_id) {
    const { data: invoice } = await ctx.admin
      .from("invoices")
      .select("total, paid_amount")
      .eq("id", body.invoice_id)
      .single();
    if (invoice) {
      const currentPaid = Number(invoice.paid_amount ?? 0);
      remaining = Number(invoice.total) - currentPaid - amount;
      if (remaining < 0) remaining = 0;
    }
  }

  const { data, error } = await ctx.admin
    .from("payment_receipts")
    .insert({
      client_id: body.client_id ?? null,
      invoice_id: body.invoice_id ?? null,
      receipt_number: receiptNumber,
      payment_date: body.payment_date ?? new Date().toISOString().slice(0, 10),
      payment_method: body.payment_method ?? "bank_transfer",
      amount_paid: amount,
      remaining_amount: remaining,
      payment_reference: body.payment_reference ?? null,
      notes: body.notes ?? null,
      show_stamp: body.show_stamp ?? true,
      show_signature: body.show_signature ?? true,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id, receipt_number")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Also record the payment in billing_payments and update invoice balance
  if (body.invoice_id) {
    await ctx.admin.from("billing_payments").insert({
      client_id: body.client_id ?? null,
      invoice_id: body.invoice_id,
      amount,
      payment_date: body.payment_date ?? new Date().toISOString().slice(0, 10),
      method: body.payment_method ?? "bank_transfer",
      reference: body.payment_reference ?? `Reçu ${receiptNumber}`,
      status: "completed",
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    });

    // Update invoice balance
    await updateInvoiceBalance(ctx.admin, body.invoice_id);
  }

  revalidatePath("/admin/facturation/paiements");
  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true, id: data!.id, receipt_number: receiptNumber });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin.from("payment_receipts").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePath("/admin/facturation/paiements");
  return NextResponse.json({ ok: true });
}

async function generateReceiptNumber(
  admin: ReturnType<typeof import("@/lib/supabase/admin").createAdminClient>
): Promise<string> {
  const year = new Date().getFullYear();
  const pattern = `REC-${year}-%`;

  const { data } = await admin
    .from("payment_receipts")
    .select("receipt_number")
    .like("receipt_number", pattern)
    .order("receipt_number", { ascending: false })
    .limit(1);

  let seq = 1;
  if (data && data.length > 0) {
    const parts = String(data[0].receipt_number).split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  return `REC-${year}-${String(seq).padStart(4, "0")}`;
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
    }
  }

  await admin
    .from("invoices")
    .update({ paid_amount: totalPaid, status: newStatus })
    .eq("id", invoiceId);
}
