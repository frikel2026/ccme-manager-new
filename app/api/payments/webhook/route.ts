import { NextResponse } from "next/server";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { getBaseUrl } from "@/lib/invoices/api-helpers";
import { handleOnlinePaymentWebhook } from "@/lib/payments/handleOnlinePaymentWebhook";

export const runtime = "nodejs";

function verifyWebhookSignature(payload: { signature?: string }): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  return payload.signature === secret;
}

export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré" }, { status: 503 });
  }

  const body = await request.json();
  const admin = createAdminClient();

  const result = await handleOnlinePaymentWebhook(
    admin,
    {
      invoice_id: body.invoice_id,
      payment_reference: body.payment_reference ?? body.reference,
      amount: Number(body.amount),
      online_transaction_id: body.transaction_id ?? body.online_transaction_id,
      provider: body.provider ?? "cmi",
      signature: body.signature,
    },
    {
      baseUrl: getBaseUrl(request),
      verifySignature: verifyWebhookSignature,
    }
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, payment_id: result.paymentId });
}
