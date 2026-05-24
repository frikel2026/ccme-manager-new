import type { SupabaseClient } from "@supabase/supabase-js";
import { recalculateInvoiceBalance } from "@/lib/invoices/calculateInvoiceBalance";
import { loadInvoiceFull } from "@/lib/invoices/invoice-context";
import { sendPaymentReceiptEmail } from "@/lib/email/sendPaymentReceiptEmail";
import { logInvoiceEmail } from "@/lib/invoices/email-log";

export type WebhookPayload = {
  invoice_id?: string;
  payment_reference?: string;
  amount: number;
  currency?: string;
  online_transaction_id?: string;
  provider?: string;
  signature?: string;
};

export async function handleOnlinePaymentWebhook(
  admin: SupabaseClient,
  payload: WebhookPayload,
  options: { baseUrl: string; verifySignature?: (payload: WebhookPayload) => boolean }
): Promise<{ ok: boolean; error?: string; paymentId?: string }> {
  if (options.verifySignature && !options.verifySignature(payload)) {
    return { ok: false, error: "Signature invalide" };
  }

  if (!payload.amount || payload.amount <= 0) {
    return { ok: false, error: "Montant invalide" };
  }

  let invoiceId = payload.invoice_id;
  if (!invoiceId && payload.payment_reference) {
    const { data } = await admin
      .from("invoices")
      .select("id")
      .or(`payment_reference.eq.${payload.payment_reference},number.eq.${payload.payment_reference}`)
      .limit(1)
      .maybeSingle();
    invoiceId = data?.id;
  }

  if (!invoiceId) {
    return { ok: false, error: "Facture introuvable" };
  }

  const { data: invoiceRow } = await admin
    .from("invoices")
    .select("id, total, paid_amount, client_id, payment_reference")
    .eq("id", invoiceId)
    .single();

  if (!invoiceRow) {
    return { ok: false, error: "Facture introuvable" };
  }

  const total = Number(invoiceRow.total);
  const currentPaid = Number(invoiceRow.paid_amount ?? 0);
  const maxPayable = Math.max(0, total - currentPaid);

  if (payload.amount > maxPayable + 0.01) {
    return { ok: false, error: "Montant supérieur au solde dû" };
  }

  const { data: payment, error: payErr } = await admin
    .from("billing_payments")
    .insert({
      invoice_id: invoiceId,
      client_id: invoiceRow.client_id,
      amount: payload.amount,
      payment_date: new Date().toISOString().slice(0, 10),
      method: "online",
      reference: payload.payment_reference ?? payload.online_transaction_id ?? null,
      payment_provider: payload.provider ?? "cmi",
      online_transaction_id: payload.online_transaction_id ?? null,
      status: "completed",
      notes: "Paiement en ligne confirmé",
    })
    .select("id")
    .single();

  if (payErr) {
    return { ok: false, error: payErr.message };
  }

  await admin
    .from("invoices")
    .update({
      online_payment_status: "paid",
      payment_method: "online_payment",
      payment_reference: payload.payment_reference ?? payload.online_transaction_id ?? null,
      online_payment_provider: payload.provider ?? "cmi",
      updated_at: new Date().toISOString(),
    })
    .eq("id", invoiceId);

  await recalculateInvoiceBalance(admin, invoiceId);

  await logInvoiceEmail(admin, {
    invoiceId,
    clientId: invoiceRow.client_id as number | null,
    type: "payment_confirmation",
    mode: "webhook",
    subject: `Paiement reçu - ${invoiceId}`,
    bodySnapshot: JSON.stringify(payload),
    status: "received",
  });

  const invoice = await loadInvoiceFull(admin, invoiceId);
  if (invoice) {
    await sendPaymentReceiptEmail(admin, invoice, {
      baseUrl: options.baseUrl,
      paymentAmount: payload.amount,
      paymentDate: new Date().toISOString().slice(0, 10),
      paymentMethod: "online_payment",
      paymentReference: payload.payment_reference ?? payload.online_transaction_id,
      mode: "webhook",
    });
  }

  return { ok: true, paymentId: payment?.id };
}
