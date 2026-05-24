import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const { document_id, document_type } = body;

  if (!document_id) {
    return NextResponse.json({ error: "document_id requis" }, { status: 400 });
  }

  // Generate a preview URL that can be used for PDF generation
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const previewUrl = `${appUrl}/admin/facturation/documents/${document_id}?type=${document_type ?? "invoice"}`;

  // For now, return the preview URL for client-side print-to-PDF
  // In production, integrate with a headless browser service (Puppeteer, Playwright, or a PDF API)
  // The PDF would be generated server-side and uploaded to Supabase Storage

  // Update the document's pdf_url field
  const table = document_type === "quote" ? "billing_quotes" : document_type === "receipt" ? "payment_receipts" : "invoices";
  await ctx.admin
    .from(table)
    .update({ pdf_url: previewUrl })
    .eq("id", document_id);

  return NextResponse.json({
    ok: true,
    pdf_url: previewUrl,
    message: "Utilisez Imprimer > Enregistrer en PDF depuis l'aperçu pour générer le PDF.",
  });
}
