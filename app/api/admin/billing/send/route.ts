import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const sendingMethod = body.sending_method ?? "email";

  // Log the sending attempt
  const { error } = await ctx.admin.from("document_sending_logs").insert({
    document_id: body.document_id ?? null,
    document_type: body.document_type ?? "invoice",
    document_number: body.document_number ?? null,
    sending_method: sendingMethod,
    recipient_email: body.recipient_email ?? null,
    recipient_phone: body.recipient_phone ?? null,
    message_subject: body.message_subject ?? null,
    message_body: body.message_body ?? null,
    pdf_url: body.pdf_url ?? null,
    status: body.status ?? "sent",
    sent_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    sent_at: new Date().toISOString(),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // For email: in production, integrate with Resend/SendGrid/SMTP here
  // For now, we log the action and return success
  // The actual email sending can be added when a provider is configured

  if (sendingMethod === "email" && body.recipient_email) {
    // TODO: integrate with email provider (Resend, SendGrid, Brevo, SMTP)
    // For now, mark as sent in the log
    console.log(`[Billing] Email would be sent to ${body.recipient_email}: ${body.message_subject}`);
  }

  return NextResponse.json({ ok: true, message: "Envoi enregistré" });
}

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const documentId = searchParams.get("document_id");

  let query = ctx.admin
    .from("document_sending_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);

  if (documentId) {
    query = query.eq("document_id", documentId);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, logs: data ?? [] });
}
