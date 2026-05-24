import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";
import { buildInvoiceSendFields } from "@/lib/invoices/invoice-send-fields";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const { data, error } = await ctx.admin
      .from("invoices")
      .select("*, clients(id, name), invoice_lines(id, description, quantity, unit_price, vat_rate, amount, position, article_id)")
      .eq("id", id)
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, invoice: data });
  }

  const { data, error } = await ctx.admin
    .from("invoices")
    .select("*, clients(id, name)")
    .order("issue_date", { ascending: false })
    .limit(200);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, invoices: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const number = body.number || (await generateInvoiceNumber(ctx.admin, body.document_type));

  const subtotal = Number(body.subtotal ?? 0);
  const vatAmount = Number(body.vat_amount ?? 0);
  const discountAmount = Number(body.discount_amount ?? 0);
  const total = Number(body.total ?? subtotal + vatAmount - discountAmount);

  const dueDate =
    body.due_date ||
    new Date(Date.now() + (body.payment_terms_days || 30) * 86400000)
      .toISOString()
      .slice(0, 10);

  const sendFields = buildInvoiceSendFields(body, dueDate);

  const { data, error } = await ctx.admin
    .from("invoices")
    .insert({
      client_id: body.client_id ?? null,
      number,
      issue_date: body.issue_date ?? new Date().toISOString().slice(0, 10),
      due_date: dueDate,
      status: body.status ?? "draft",
      document_type: body.document_type ?? "invoice",
      subtotal,
      vat_amount: vatAmount,
      discount_amount: discountAmount,
      discount_pct: Number(body.discount_pct ?? 0),
      total,
      paid_amount: body.paid_amount ?? 0,
      currency: body.currency ?? "MAD",
      notes: body.notes ?? null,
      payment_terms_days: body.payment_terms_days ?? 30,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
      ...sendFields,
      balance_due: sendFields.balance_due ?? total,
    })
    .select("id, number")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.lines && Array.isArray(body.lines) && body.lines.length > 0) {
    const lineRows = body.lines.map((line: Record<string, unknown>, idx: number) => ({
      invoice_id: data!.id,
      description: line.description ?? "",
      quantity: Number(line.quantity ?? 1),
      unit_price: Number(line.unit_price ?? 0),
      vat_rate: Number(line.vat_rate ?? 20),
      amount: Number(line.amount ?? Number(line.quantity ?? 1) * Number(line.unit_price ?? 0)),
      position: idx + 1,
      article_id: line.article_id ?? null,
    }));

    const { error: linesErr } = await ctx.admin.from("invoice_lines").insert(lineRows);
    if (linesErr) {
      return NextResponse.json(
        { error: `Facture créée (${data!.number}) mais erreur lignes: ${linesErr.message}` },
        { status: 500 }
      );
    }
  }

  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true, id: data!.id, number: data!.number });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, lines, ...updates } = body;

  const { error } = await ctx.admin.from("invoices").update(updates).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (lines && Array.isArray(lines)) {
    await ctx.admin.from("invoice_lines").delete().eq("invoice_id", id);
    if (lines.length > 0) {
      const lineRows = lines.map((line: Record<string, unknown>, idx: number) => ({
        invoice_id: id,
        description: line.description ?? "",
        quantity: Number(line.quantity ?? 1),
        unit_price: Number(line.unit_price ?? 0),
        vat_rate: Number(line.vat_rate ?? 20),
        amount: Number(line.amount ?? Number(line.quantity ?? 1) * Number(line.unit_price ?? 0)),
        position: idx + 1,
        article_id: line.article_id ?? null,
      }));
      await ctx.admin.from("invoice_lines").insert(lineRows);
    }
  }

  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  await ctx.admin.from("invoice_lines").delete().eq("invoice_id", id);
  const { error } = await ctx.admin.from("invoices").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePath("/admin/facturation/factures");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

async function generateInvoiceNumber(
  admin: ReturnType<typeof import("@/lib/supabase/admin").createAdminClient>,
  documentType?: string
): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = documentType === "credit_note" ? "AV" : "FAC";
  const pattern = `${prefix}-${year}-%`;

  const { data } = await admin
    .from("invoices")
    .select("number")
    .like("number", pattern)
    .order("number", { ascending: false })
    .limit(1);

  let seq = 1;
  if (data && data.length > 0) {
    const last = String(data[0].number);
    const parts = last.split("-");
    const lastSeq = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastSeq)) seq = lastSeq + 1;
  }

  return `${prefix}-${year}-${String(seq).padStart(4, "0")}`;
}
