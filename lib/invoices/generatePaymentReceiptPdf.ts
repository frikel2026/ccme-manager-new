import type { SupabaseClient } from "@supabase/supabase-js";

export type ReceiptPdfInput = {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  issueDate: string;
  invoiceTotal: number;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: string;
  paymentReference?: string | null;
  balanceDue: number;
  baseUrl: string;
};

function receiptHtml(input: ReceiptPdfInput): string {
  const partial = input.balanceDue > 0;
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8"/><title>Accusé de règlement ${input.invoiceNumber}</title>
<style>
body{font-family:Georgia,serif;color:#1a2b4a;margin:40px}
h1{font-size:22px;color:#0f2744}
.meta{margin:16px 0;line-height:1.6}
.footer{margin-top:40px;font-size:12px;color:#666}
</style></head>
<body>
<h1>Accusé de règlement</h1>
<p><strong>CCME — Consulting Maghreb Expertise</strong><br/>info@ccme.ma · 0660040804 / 0644080749</p>
<div class="meta">
<p><strong>Client :</strong> ${input.clientName}</p>
<p><strong>Facture n° :</strong> ${input.invoiceNumber}</p>
<p><strong>Date facture :</strong> ${input.issueDate}</p>
<p><strong>Montant facture TTC :</strong> ${input.invoiceTotal.toLocaleString("fr-MA")} DH</p>
<p><strong>Montant réglé :</strong> ${input.amountPaid.toLocaleString("fr-MA")} DH</p>
<p><strong>Date règlement :</strong> ${input.paymentDate}</p>
<p><strong>Mode :</strong> ${input.paymentMethod}</p>
${input.paymentReference ? `<p><strong>Référence :</strong> ${input.paymentReference}</p>` : ""}
<p><strong>Solde restant dû :</strong> ${input.balanceDue.toLocaleString("fr-MA")} DH</p>
</div>
<p>${partial ? "Ce règlement a été imputé sur votre facture. Un solde reste dû." : "Votre facture est désormais totalement réglée."}</p>
<p class="footer">Le présent document atteste la réception du règlement mentionné ci-dessus.</p>
</body></html>`;
}

export async function generatePaymentReceiptPdf(
  admin: SupabaseClient,
  input: ReceiptPdfInput
): Promise<{ html: string; url: string }> {
  const html = receiptHtml(input);
  const url = `${input.baseUrl.replace(/\/$/, "")}/admin/facturation/documents/${input.invoiceId}?type=receipt`;

  await admin
    .from("invoices")
    .update({
      receipt_pdf_url: url,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.invoiceId);

  return { html, url };
}
