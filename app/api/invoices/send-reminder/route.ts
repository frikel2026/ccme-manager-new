import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getBaseUrl, jsonError, requireInvoiceApi } from "@/lib/invoices/api-helpers";
import { loadInvoiceFull } from "@/lib/invoices/invoice-context";
import { sendPaymentReminderEmail } from "@/lib/email/sendPaymentReminderEmail";
import { ensureInvoicePdfUrl } from "@/lib/invoices/generateInvoicePdf";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  const invoiceId = body.invoice_id ?? body.id;
  if (!invoiceId) return jsonError("invoice_id requis");

  const invoice = await loadInvoiceFull(ctx.admin, String(invoiceId));
  if (!invoice) return jsonError("Facture introuvable", 404);

  if (!invoice.pdf_url) {
    await ensureInvoicePdfUrl(ctx.admin, invoice, getBaseUrl(request));
  }

  const result = await sendPaymentReminderEmail(ctx.admin, invoice, {
    mode: "manual",
    createdBy: ctx.session.userId,
  });

  if (!result.ok) return jsonError(result.error ?? "Échec envoi", 500);

  revalidatePath("/admin/facturation/factures");
  return NextResponse.json({ ok: true, simulated: result.simulated });
}
