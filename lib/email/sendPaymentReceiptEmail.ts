import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./sendEmail";
import {
  clientDisplayName,
  formatMad,
  resolveInvoiceEmail,
  type InvoiceRecord,
} from "@/lib/invoices/invoice-context";
import { logInvoiceEmail } from "@/lib/invoices/email-log";
import { generatePaymentReceiptPdf } from "@/lib/invoices/generatePaymentReceiptPdf";
import { computeBalanceDue } from "@/lib/invoices/calculateInvoiceBalance";

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Espèces",
  bank_transfer: "Virement bancaire",
  bank_deposit: "Versement bancaire",
  cheque: "Chèque",
  online: "Paiement en ligne",
  online_payment: "Paiement en ligne",
  other: "Autre",
};

export async function sendPaymentReceiptEmail(
  admin: SupabaseClient,
  invoice: InvoiceRecord,
  options: {
    baseUrl: string;
    paymentAmount: number;
    paymentDate: string;
    paymentMethod: string;
    paymentReference?: string | null;
    mode: "manual" | "automatic" | "webhook";
    createdBy?: string | null;
  }
): Promise<{ ok: boolean; simulated?: boolean; error?: string }> {
  const emailTo = resolveInvoiceEmail(invoice);
  if (!emailTo) {
    return { ok: false, error: "E-mail de facturation manquant" };
  }

  const balanceDue = computeBalanceDue(Number(invoice.total), Number(invoice.paid_amount ?? 0));
  const clientName = clientDisplayName(invoice);
  const methodLabel = PAYMENT_METHOD_LABELS[options.paymentMethod] ?? options.paymentMethod;

  const paymentStatusSentence =
    balanceDue <= 0
      ? "Votre facture est désormais totalement réglée."
      : `Ce règlement a été imputé sur votre facture. Le solde restant dû est de ${formatMad(balanceDue)} DH.`;

  const subject = `Accusé de règlement - Facture n° ${invoice.number}`;

  const { html: receiptHtml } = await generatePaymentReceiptPdf(admin, {
    invoiceId: invoice.id,
    invoiceNumber: invoice.number,
    clientName,
    issueDate: String(invoice.issue_date),
    invoiceTotal: Number(invoice.total),
    amountPaid: options.paymentAmount,
    paymentDate: options.paymentDate,
    paymentMethod: methodLabel,
    paymentReference: options.paymentReference,
    balanceDue,
    baseUrl: options.baseUrl,
  });

  const html = `
<p>Bonjour ${clientName},</p>
<p>Nous accusons réception de votre règlement relatif à la facture n° <strong>${invoice.number}</strong>.</p>
<ul>
<li>Montant réglé : ${formatMad(options.paymentAmount)} DH</li>
<li>Date de règlement : ${options.paymentDate}</li>
<li>Mode de paiement : ${methodLabel}</li>
${options.paymentReference ? `<li>Référence paiement : ${options.paymentReference}</li>` : ""}
</ul>
<p>${paymentStatusSentence}</p>
<p>Nous vous remercions pour votre confiance.</p>
<p>Cordialement,<br/>CCME - Consulting Maghreb Expertise<br/>info@ccme.ma<br/>0660040804 / 0644080749</p>
`;

  const result = await sendEmail({ to: emailTo, cc: invoice.email_cc, subject, html });

  await logInvoiceEmail(admin, {
    invoiceId: invoice.id,
    clientId: invoice.client_id,
    type: result.ok ? "payment_receipt" : "failed_send",
    mode: options.mode,
    emailTo,
    emailCc: invoice.email_cc,
    subject,
    bodySnapshot: html,
    status: result.ok ? (result.simulated ? "simulated" : "sent") : "failed",
    errorMessage: result.error,
    createdBy: options.createdBy,
    simulated: result.simulated,
  });

  if (!result.ok) return { ok: false, error: result.error };

  await admin
    .from("invoices")
    .update({
      receipt_sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", invoice.id);

  return { ok: true, simulated: result.simulated };
}
