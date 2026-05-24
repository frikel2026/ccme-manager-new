import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getBaseUrl, jsonError, requireInvoiceApi } from "@/lib/invoices/api-helpers";
import { loadInvoiceFull } from "@/lib/invoices/invoice-context";
import { sendPaymentReceiptEmail } from "@/lib/email/sendPaymentReceiptEmail";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  const invoiceId = body.invoice_id ?? body.id;
  if (!invoiceId) return jsonError("invoice_id requis");

  const invoice = await loadInvoiceFull(ctx.admin, String(invoiceId));
  if (!invoice) return jsonError("Facture introuvable", 404);

  const paymentAmount = Number(body.payment_amount ?? body.amount ?? invoice.paid_amount ?? 0);
  if (paymentAmount <= 0) return jsonError("Montant de paiement requis");

  const result = await sendPaymentReceiptEmail(ctx.admin, invoice, {
    baseUrl: getBaseUrl(request),
    paymentAmount,
    paymentDate: body.payment_date ?? new Date().toISOString().slice(0, 10),
    paymentMethod: body.payment_method ?? invoice.payment_method ?? "bank_transfer",
    paymentReference: body.payment_reference ?? invoice.payment_reference,
    mode: "manual",
    createdBy: ctx.session.userId,
  });

  if (!result.ok) return jsonError(result.error ?? "Échec envoi", 500);

  revalidatePath("/admin/facturation/factures");
  return NextResponse.json({ ok: true, simulated: result.simulated });
}
