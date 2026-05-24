import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getBaseUrl, jsonError, requireInvoiceApi } from "@/lib/invoices/api-helpers";
import { loadInvoiceFull } from "@/lib/invoices/invoice-context";
import { recalculateInvoiceBalance } from "@/lib/invoices/calculateInvoiceBalance";
import { sendPaymentReceiptEmail } from "@/lib/email/sendPaymentReceiptEmail";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  const invoiceId = body.invoice_id ?? body.id;
  const amount = Number(body.amount);
  if (!invoiceId) return jsonError("invoice_id requis");
  if (!amount || amount <= 0) return jsonError("Montant invalide");

  const { data: invoiceRow } = await ctx.admin
    .from("invoices")
    .select("client_id, total, paid_amount")
    .eq("id", invoiceId)
    .single();

  if (!invoiceRow) return jsonError("Facture introuvable", 404);

  const { data: payment, error } = await ctx.admin
    .from("billing_payments")
    .insert({
      invoice_id: invoiceId,
      client_id: invoiceRow.client_id,
      amount,
      payment_date: body.payment_date ?? new Date().toISOString().slice(0, 10),
      method: body.payment_method ?? body.method ?? "bank_transfer",
      reference: body.payment_reference ?? body.reference ?? null,
      proof_url: body.proof_url ?? null,
      status: "completed",
      notes: body.notes ?? null,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id")
    .single();

  if (error) return jsonError(error.message, 500);

  await recalculateInvoiceBalance(ctx.admin, String(invoiceId));

  if (body.send_receipt) {
    const invoice = await loadInvoiceFull(ctx.admin, String(invoiceId));
    if (invoice) {
      await sendPaymentReceiptEmail(ctx.admin, invoice, {
        baseUrl: getBaseUrl(request),
        paymentAmount: amount,
        paymentDate: body.payment_date ?? new Date().toISOString().slice(0, 10),
        paymentMethod: body.payment_method ?? body.method ?? "bank_transfer",
        paymentReference: body.payment_reference ?? body.reference,
        mode: "manual",
        createdBy: ctx.session.userId,
      });
    }
  }

  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation/paiements");
  return NextResponse.json({ ok: true, payment_id: payment?.id });
}
