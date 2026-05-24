import type { SupabaseClient } from "@supabase/supabase-js";
import type { InvoiceRecord } from "./types";

/**
 * Ensures invoice has a preview/pdf URL.
 * Full server-side PDF generation can be added later; for now we use the document preview route.
 */
export async function ensureInvoicePdfUrl(
  admin: SupabaseClient,
  invoice: InvoiceRecord,
  baseUrl: string
): Promise<string> {
  if (invoice.pdf_url?.trim()) {
    return invoice.pdf_url;
  }

  const previewUrl = `${baseUrl.replace(/\/$/, "")}/admin/facturation/documents/${invoice.id}?type=invoice`;

  await admin
    .from("invoices")
    .update({ pdf_url: previewUrl, updated_at: new Date().toISOString() })
    .eq("id", invoice.id);

  return previewUrl;
}
