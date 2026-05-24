import { NextResponse } from "next/server";
import { jsonError, requireInvoiceApi } from "@/lib/invoices/api-helpers";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const { id } = await params;
  if (!id) return jsonError("id requis");

  const [logsRes, paymentsRes, invoiceRes] = await Promise.all([
    ctx.admin
      .from("invoice_email_logs")
      .select("*")
      .eq("invoice_id", id)
      .order("created_at", { ascending: false }),
    ctx.admin
      .from("billing_payments")
      .select("id, amount, payment_date, method, reference, status, created_at")
      .eq("invoice_id", id)
      .order("created_at", { ascending: false }),
    ctx.admin
      .from("invoices")
      .select("id, number, status, created_at, last_sent_at, last_reminder_at, receipt_sent_at, paid_at")
      .eq("id", id)
      .single(),
  ]);

  if (invoiceRes.error) return jsonError(invoiceRes.error.message, 404);

  const timeline: Array<Record<string, unknown>> = [];

  if (invoiceRes.data) {
    timeline.push({
      type: "invoice_created",
      at: invoiceRes.data.created_at,
      label: `Facture ${invoiceRes.data.number} créée`,
    });
    if (invoiceRes.data.last_sent_at) {
      timeline.push({
        type: "invoice_sent",
        at: invoiceRes.data.last_sent_at,
        label: "Facture envoyée",
      });
    }
    if (invoiceRes.data.last_reminder_at) {
      timeline.push({
        type: "payment_reminder",
        at: invoiceRes.data.last_reminder_at,
        label: "Rappel de paiement envoyé",
      });
    }
    if (invoiceRes.data.paid_at) {
      timeline.push({
        type: "payment_received",
        at: invoiceRes.data.paid_at,
        label: "Facture marquée payée",
      });
    }
    if (invoiceRes.data.receipt_sent_at) {
      timeline.push({
        type: "payment_receipt",
        at: invoiceRes.data.receipt_sent_at,
        label: "Accusé de règlement envoyé",
      });
    }
  }

  for (const p of paymentsRes.data ?? []) {
    timeline.push({
      type: "payment_received",
      at: p.created_at,
      label: `Paiement ${Number(p.amount).toLocaleString("fr-MA")} MAD`,
      detail: p,
    });
  }

  for (const log of logsRes.data ?? []) {
    timeline.push({
      type: log.type,
      at: log.sent_at ?? log.created_at,
      label: log.subject ?? log.type,
      detail: log,
      status: log.status,
    });
  }

  timeline.sort((a, b) => new Date(String(b.at)).getTime() - new Date(String(a.at)).getTime());

  return NextResponse.json({
    ok: true,
    invoice: invoiceRes.data,
    email_logs: logsRes.data ?? [],
    payments: paymentsRes.data ?? [],
    timeline,
  });
}
