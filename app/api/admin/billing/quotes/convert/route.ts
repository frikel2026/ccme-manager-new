import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  if (!body.quote_id) {
    return NextResponse.json({ error: "quote_id requis" }, { status: 400 });
  }

  const { data: quote, error: qErr } = await ctx.admin
    .from("billing_quotes")
    .select("*, billing_quote_items(*)")
    .eq("id", body.quote_id)
    .single();

  if (qErr || !quote) {
    return NextResponse.json({ error: "Devis introuvable" }, { status: 404 });
  }

  if (quote.status === "converted") {
    return NextResponse.json({ error: "Devis déjà converti" }, { status: 400 });
  }

  const year = new Date().getFullYear();
  const pattern = `FAC-${year}-%`;
  const { data: lastInv } = await ctx.admin
    .from("invoices")
    .select("number")
    .like("number", pattern)
    .order("number", { ascending: false })
    .limit(1);

  let seq = 1;
  if (lastInv && lastInv.length > 0) {
    const parts = String(lastInv[0].number).split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  const invoiceNumber = `FAC-${year}-${String(seq).padStart(4, "0")}`;

  const dueDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const { data: invoice, error: iErr } = await ctx.admin
    .from("invoices")
    .insert({
      client_id: quote.client_id,
      number: invoiceNumber,
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: dueDate,
      status: "draft",
      document_type: "invoice",
      subtotal: Number(quote.subtotal),
      vat_amount: Number(quote.vat_amount),
      discount_amount: Number(quote.discount_amount ?? 0),
      discount_pct: Number(quote.discount_pct ?? 0),
      total: Number(quote.total),
      paid_amount: 0,
      currency: quote.currency,
      quote_id: quote.id,
      notes: `Converti depuis devis ${quote.number}`,
      payment_terms_days: 30,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id, number")
    .single();

  if (iErr) return NextResponse.json({ error: iErr.message }, { status: 500 });

  const items = quote.billing_quote_items as Array<Record<string, unknown>> ?? [];
  if (items.length > 0) {
    const lineRows = items.map((item, idx: number) => ({
      invoice_id: invoice!.id,
      description: item.description ?? "",
      quantity: Number(item.quantity ?? 1),
      unit_price: Number(item.unit_price ?? 0),
      vat_rate: Number(item.vat_rate ?? 20),
      amount: Number(item.amount ?? 0),
      position: idx + 1,
      article_id: (item.article_id as string) ?? null,
    }));
    await ctx.admin.from("invoice_lines").insert(lineRows);
  }

  await ctx.admin
    .from("billing_quotes")
    .update({ status: "converted" })
    .eq("id", body.quote_id);

  revalidatePath("/admin/facturation/devis");
  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({
    ok: true,
    invoice_id: invoice!.id,
    invoice_number: invoice!.number,
  });
}
