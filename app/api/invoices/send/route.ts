import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getBaseUrl, jsonError, requireInvoiceApi } from "@/lib/invoices/api-helpers";
import { loadInvoiceFull } from "@/lib/invoices/invoice-context";
import { sendInvoiceEmail } from "@/lib/email/sendInvoiceEmail";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  const invoiceId = body.invoice_id ?? body.id;
  if (!invoiceId) return jsonError("invoice_id requis");

  const invoice = await loadInvoiceFull(ctx.admin, String(invoiceId));
  if (!invoice) return jsonError("Facture introuvable", 404);

  const result = await sendInvoiceEmail(ctx.admin, invoice, {
    baseUrl: getBaseUrl(request),
    mode: body.mode === "automatic" ? "automatic" : "manual",
    createdBy: ctx.session.userId,
    resend: Boolean(body.resend),
  });

  if (!result.ok) return jsonError(result.error ?? "Échec envoi", 500);

  revalidatePath("/admin/facturation/factures");
  return NextResponse.json({ ok: true, simulated: result.simulated });
}
