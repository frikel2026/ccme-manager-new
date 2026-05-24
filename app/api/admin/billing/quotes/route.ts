import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (id) {
    const { data, error } = await ctx.admin
      .from("billing_quotes")
      .select("*, clients(id, name), billing_quote_items(id, description, quantity, unit_price, vat_rate, amount, position, article_id)")
      .eq("id", id)
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, quote: data });
  }

  const { data, error } = await ctx.admin
    .from("billing_quotes")
    .select("*, clients(id, name)")
    .order("issue_date", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, quotes: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const number = body.number || (await generateQuoteNumber(ctx.admin));

  const validUntil =
    body.valid_until ||
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const { data, error } = await ctx.admin
    .from("billing_quotes")
    .insert({
      client_id: body.client_id ?? null,
      number,
      issue_date: body.issue_date ?? new Date().toISOString().slice(0, 10),
      valid_until: validUntil,
      status: body.status ?? "draft",
      subtotal: Number(body.subtotal ?? 0),
      vat_amount: Number(body.vat_amount ?? 0),
      discount_amount: Number(body.discount_amount ?? 0),
      discount_pct: Number(body.discount_pct ?? 0),
      total: Number(body.total ?? 0),
      currency: body.currency ?? "MAD",
      notes: body.notes ?? null,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id, number")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.lines && Array.isArray(body.lines) && body.lines.length > 0) {
    const lineRows = body.lines.map((line: Record<string, unknown>, idx: number) => ({
      quote_id: data!.id,
      description: line.description ?? "",
      quantity: Number(line.quantity ?? 1),
      unit_price: Number(line.unit_price ?? 0),
      vat_rate: Number(line.vat_rate ?? 20),
      amount: Number(line.amount ?? Number(line.quantity ?? 1) * Number(line.unit_price ?? 0)),
      position: idx + 1,
      article_id: line.article_id ?? null,
    }));

    await ctx.admin.from("billing_quote_items").insert(lineRows);
  }

  revalidatePath("/admin/facturation/devis");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true, id: data!.id, number: data!.number });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, lines, ...updates } = body;

  const { error } = await ctx.admin.from("billing_quotes").update(updates).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (lines && Array.isArray(lines)) {
    await ctx.admin.from("billing_quote_items").delete().eq("quote_id", id);
    if (lines.length > 0) {
      const lineRows = lines.map((line: Record<string, unknown>, idx: number) => ({
        quote_id: id,
        description: line.description ?? "",
        quantity: Number(line.quantity ?? 1),
        unit_price: Number(line.unit_price ?? 0),
        vat_rate: Number(line.vat_rate ?? 20),
        amount: Number(line.amount ?? Number(line.quantity ?? 1) * Number(line.unit_price ?? 0)),
        position: idx + 1,
        article_id: line.article_id ?? null,
      }));
      await ctx.admin.from("billing_quote_items").insert(lineRows);
    }
  }

  revalidatePath("/admin/facturation/devis");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  await ctx.admin.from("billing_quote_items").delete().eq("quote_id", id);
  const { error } = await ctx.admin.from("billing_quotes").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePath("/admin/facturation/devis");
  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}

async function generateQuoteNumber(
  admin: ReturnType<typeof import("@/lib/supabase/admin").createAdminClient>
): Promise<string> {
  const year = new Date().getFullYear();
  const pattern = `DEV-${year}-%`;

  const { data } = await admin
    .from("billing_quotes")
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

  return `DEV-${year}-${String(seq).padStart(4, "0")}`;
}
