import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  if (!body.invoice_id && !body.client_id) {
    return NextResponse.json(
      { error: "invoice_id ou client_id requis" },
      { status: 400 }
    );
  }

  let sourceInvoice: Record<string, unknown> | null = null;
  let lines: Array<Record<string, unknown>> = [];

  if (body.invoice_id) {
    const { data } = await ctx.admin
      .from("invoices")
      .select("*, invoice_lines(*)")
      .eq("id", body.invoice_id)
      .single();
    sourceInvoice = data as Record<string, unknown> | null;
    lines = (data?.invoice_lines as Array<Record<string, unknown>>) ?? [];
  }

  const year = new Date().getFullYear();
  const pattern = `AV-${year}-%`;
  const { data: lastAv } = await ctx.admin
    .from("invoices")
    .select("number")
    .like("number", pattern)
    .order("number", { ascending: false })
    .limit(1);

  let seq = 1;
  if (lastAv && lastAv.length > 0) {
    const parts = String(lastAv[0].number).split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }
  const creditNumber = `AV-${year}-${String(seq).padStart(4, "0")}`;

  const amount = body.amount ?? (sourceInvoice ? Number(sourceInvoice.total) : 0);
  const subtotal = body.subtotal ?? (sourceInvoice ? Number(sourceInvoice.subtotal) : amount / 1.2);
  const vatAmount = body.vat_amount ?? (sourceInvoice ? Number(sourceInvoice.vat_amount) : amount - subtotal);

  const { data: creditNote, error } = await ctx.admin
    .from("invoices")
    .insert({
      client_id: body.client_id ?? (sourceInvoice?.client_id as string) ?? null,
      number: creditNumber,
      issue_date: new Date().toISOString().slice(0, 10),
      due_date: new Date().toISOString().slice(0, 10),
      status: "paid",
      document_type: "credit_note",
      subtotal: -Math.abs(Number(subtotal)),
      vat_amount: -Math.abs(Number(vatAmount)),
      total: -Math.abs(Number(amount)),
      paid_amount: -Math.abs(Number(amount)),
      currency: (sourceInvoice?.currency as string) ?? body.currency ?? "MAD",
      notes: body.reason
        ? `Avoir: ${body.reason}`
        : sourceInvoice
          ? `Avoir sur facture ${sourceInvoice.number}`
          : "Avoir client",
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id, number")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (lines.length > 0 && !body.partial) {
    const creditLines = lines.map((l, idx) => ({
      invoice_id: creditNote!.id,
      description: `[Avoir] ${l.description}`,
      quantity: -Math.abs(Number(l.quantity)),
      unit_price: Number(l.unit_price),
      vat_rate: Number(l.vat_rate),
      amount: -Math.abs(Number(l.amount)),
      position: idx + 1,
      article_id: (l.article_id as string) ?? null,
    }));
    await ctx.admin.from("invoice_lines").insert(creditLines);
  }

  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({
    ok: true,
    id: creditNote!.id,
    number: creditNote!.number,
  });
}
