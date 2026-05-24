import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getBaseUrl, requireInvoiceApi } from "@/lib/invoices/api-helpers";
import { processAutomaticInvoiceSending } from "@/lib/invoices/process-jobs";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireInvoiceApi();
  if ("error" in ctx) return ctx.error;

  const cronSecret = process.env.CRON_SECRET;
  const header = request.headers.get("x-cron-secret");
  if (cronSecret && header !== cronSecret && !ctx.session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const result = await processAutomaticInvoiceSending(ctx.admin, getBaseUrl(request));
  revalidatePath("/admin/facturation/factures");
  return NextResponse.json({ ok: true, ...result });
}
