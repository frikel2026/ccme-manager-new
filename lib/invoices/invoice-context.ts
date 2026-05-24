import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvoiceRecord } from "./types";

export type { InvoiceRecord };
import { computeBalanceDue } from "./calculateInvoiceBalance";

export function clientDisplayName(invoice: InvoiceRecord): string {
  const c = invoice.clients;
  return c?.raison_sociale || c?.name || "Client";
}

export function resolveInvoiceEmail(invoice: InvoiceRecord): string | null {
  return (
    invoice.email_to?.trim() ||
    invoice.clients?.billing_email?.trim() ||
    invoice.clients?.email?.trim() ||
    null
  );
}

export function formatMad(amount: number): string {
  return amount.toLocaleString("fr-MA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export async function loadInvoiceFull(
  admin: SupabaseClient,
  invoiceId: string
): Promise<InvoiceRecord | null> {
  const { data } = await admin
    .from("invoices")
    .select(
      "*, clients(id, name, raison_sociale, billing_email, email, billing_cc_email)"
    )
    .eq("id", invoiceId)
    .single();

  if (!data) return null;

  const inv = data as InvoiceRecord;
  inv.balance_due = computeBalanceDue(Number(inv.total), Number(inv.paid_amount ?? 0));
  return inv;
}

export function paymentLinkSection(paymentLink?: string | null): string {
  if (!paymentLink?.trim()) return "";
  return `<p>Vous pouvez régler votre facture en ligne via le lien sécurisé suivant :<br/><a href="${paymentLink}">${paymentLink}</a></p>`;
}
