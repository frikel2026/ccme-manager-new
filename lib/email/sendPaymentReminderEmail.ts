import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail } from "./sendEmail";
import {
  clientDisplayName,
  formatMad,
  paymentLinkSection,
  resolveInvoiceEmail,
  type InvoiceRecord,
} from "@/lib/invoices/invoice-context";
import { logInvoiceEmail } from "@/lib/invoices/email-log";
import { computeBalanceDue } from "@/lib/invoices/calculateInvoiceBalance";
import { computeNextReminderAt, parseReminderSchedule } from "@/lib/invoices/schedulePaymentReminders";

export async function sendPaymentReminderEmail(
  admin: SupabaseClient,
  invoice: InvoiceRecord,
  options: {
    mode: "manual" | "automatic";
    createdBy?: string | null;
    stepKey?: string | null;
  }
): Promise<{ ok: boolean; simulated?: boolean; error?: string }> {
  if (invoice.status === "paid" || invoice.status === "cancelled") {
    return { ok: false, error: "Facture déjà soldée ou annulée" };
  }

  const balanceDue = computeBalanceDue(Number(invoice.total), Number(invoice.paid_amount ?? 0));
  if (balanceDue <= 0) {
    return { ok: false, error: "Aucun solde dû" };
  }

  const emailTo = resolveInvoiceEmail(invoice);
  if (!emailTo) {
    return { ok: false, error: "E-mail de facturation manquant" };
  }

  if (!invoice.pdf_url && !invoice.payment_link) {
    return { ok: false, error: "PDF ou lien de paiement requis" };
  }

  const clientName = clientDisplayName(invoice);
  const subject = `Rappel de paiement - Facture n° ${invoice.number}`;

  const html = `
<p>Bonjour ${clientName},</p>
<p>Ceci est un rappel concernant la facture n° <strong>${invoice.number}</strong> émise le ${invoice.issue_date}, dont l'échéance est fixée au ${invoice.due_date ?? "—"}.</p>
<p><strong>Montant dû : ${formatMad(balanceDue)} DH</strong></p>
<p>Sauf erreur ou règlement déjà effectué, nous vous invitons à procéder au paiement dans les meilleurs délais.</p>
<p><strong>Modes de paiement :</strong></p>
<ul>
<li>Virement bancaire</li>
<li>Versement bancaire</li>
<li>Paiement en ligne si activé</li>
</ul>
${paymentLinkSection(invoice.payment_link)}
<p>Après règlement, merci de nous transmettre le justificatif de paiement.</p>
<p>Cordialement,<br/>CCME - Consulting Maghreb Expertise<br/>info@ccme.ma<br/>0660040804 / 0644080749</p>
`;

  const result = await sendEmail({ to: emailTo, cc: invoice.email_cc, subject, html });

  await logInvoiceEmail(admin, {
    invoiceId: invoice.id,
    clientId: invoice.client_id,
    type: result.ok ? "payment_reminder" : "failed_send",
    mode: options.mode,
    emailTo,
    emailCc: invoice.email_cc,
    subject,
    bodySnapshot: html + (options.stepKey ? `\n<!-- step:${options.stepKey} -->` : ""),
    status: result.ok ? (result.simulated ? "simulated" : "sent") : "failed",
    errorMessage: result.error,
    createdBy: options.createdBy,
    simulated: result.simulated,
  });

  if (!result.ok) return { ok: false, error: result.error };

  const schedule = parseReminderSchedule(invoice.reminder_schedule);
  const nextReminder =
    invoice.due_date && invoice.reminder_mode === "automatic"
      ? computeNextReminderAt(String(invoice.due_date), schedule, new Date())
      : null;

  const newStatus =
    invoice.due_date && new Date(String(invoice.due_date)) < new Date() ? "overdue" : "reminded";

  await admin
    .from("invoices")
    .update({
      status: newStatus,
      last_reminder_at: new Date().toISOString(),
      next_reminder_at: nextReminder,
      updated_at: new Date().toISOString(),
    })
    .eq("id", invoice.id);

  return { ok: true, simulated: result.simulated };
}
