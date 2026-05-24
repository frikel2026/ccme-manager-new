import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./sendEmail";
import {
  clientDisplayName,
  formatMad,
  paymentLinkSection,
  resolveInvoiceEmail,
  type InvoiceRecord,
} from "@/lib/invoices/invoice-context";
import { ensureInvoicePdfUrl } from "@/lib/invoices/generateInvoicePdf";
import { logInvoiceEmail } from "@/lib/invoices/email-log";
import { computeBalanceDue } from "@/lib/invoices/calculateInvoiceBalance";

export type SendInvoiceEmailResult = {
  ok: boolean;
  simulated?: boolean;
  error?: string;
};

export async function sendInvoiceEmail(
  admin: SupabaseClient,
  invoice: InvoiceRecord,
  options: {
    baseUrl: string;
    mode: "manual" | "automatic";
    createdBy?: string | null;
    resend?: boolean;
  }
): Promise<SendInvoiceEmailResult> {
  const emailTo = resolveInvoiceEmail(invoice);
  if (!emailTo) {
    return { ok: false, error: "E-mail de facturation manquant" };
  }

  await ensureInvoicePdfUrl(admin, invoice, options.baseUrl);

  const clientName = clientDisplayName(invoice);
  const balanceDue = computeBalanceDue(Number(invoice.total), Number(invoice.paid_amount ?? 0));
  const subject = `Facture n° ${invoice.number} - CCME / Consulting Maghreb Expertise`;

  const html = `
<p>Bonjour ${clientName},</p>
<p>Veuillez trouver ci-joint votre facture n° <strong>${invoice.number}</strong> émise le ${invoice.issue_date}.</p>
<ul>
<li>Montant HT : ${formatMad(Number(invoice.subtotal))} DH</li>
<li>TVA : ${formatMad(Number(invoice.vat_amount))} DH</li>
<li>Montant TTC : ${formatMad(Number(invoice.total))} DH</li>
<li>Solde dû : ${formatMad(balanceDue)} DH</li>
<li>Date d'échéance : ${invoice.due_date ?? "—"}</li>
</ul>
<p><strong>Modes de paiement disponibles :</strong></p>
<ul>
<li>Virement bancaire</li>
<li>Versement bancaire</li>
<li>Paiement en ligne si activé</li>
</ul>
${paymentLinkSection(invoice.payment_link)}
<p>Après règlement, merci de nous envoyer le justificatif de paiement.</p>
<p>Cordialement,<br/>CCME - Consulting Maghreb Expertise<br/>info@ccme.ma<br/>0660040804 / 0644080749</p>
`;

  const result = await sendEmail({
    to: emailTo,
    cc: invoice.email_cc,
    subject,
    html,
  });

  await logInvoiceEmail(admin, {
    invoiceId: invoice.id,
    clientId: invoice.client_id,
    type: result.ok ? (result.simulated ? "simulated_send" : "invoice_send") : "failed_send",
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

  if (!result.ok) {
    return { ok: false, error: result.error };
  }

  await admin
    .from("invoices")
    .update({
      status: invoice.status === "draft" ? "sent" : invoice.status === "issued" ? "sent" : invoice.status,
      last_sent_at: new Date().toISOString(),
      sent_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", invoice.id);

  return { ok: true, simulated: result.simulated };
}
