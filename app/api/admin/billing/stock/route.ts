import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("billing_stock_movements")
    .select("*, billing_articles(name)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, movements: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  if (!body.article_id) {
    return NextResponse.json({ error: "article_id requis" }, { status: 400 });
  }

  const quantity = Number(body.quantity);
  const movementType = body.movement_type ?? "in";

  const { data, error } = await ctx.admin
    .from("billing_stock_movements")
    .insert({
      article_id: body.article_id,
      movement_type: movementType,
      quantity,
      warehouse: body.warehouse ?? "Principal",
      reference: body.reference ?? null,
      notes: body.notes ?? null,
      created_by: ctx.session.userId !== "dev-bypass" ? ctx.session.userId : null,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const delta = movementType === "out" ? -quantity : quantity;
  const { data: art } = await ctx.admin
    .from("billing_articles")
    .select("stock_quantity")
    .eq("id", body.article_id)
    .single();
  const currentStock = Number(art?.stock_quantity ?? 0);
  await ctx.admin
    .from("billing_articles")
    .update({ stock_quantity: currentStock + delta })
    .eq("id", body.article_id);

  revalidatePath("/admin/facturation/stock");
  revalidatePath("/admin/facturation/articles");
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { data: movement } = await ctx.admin
    .from("billing_stock_movements")
    .select("article_id, movement_type, quantity")
    .eq("id", id)
    .single();

  const { error } = await ctx.admin.from("billing_stock_movements").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (movement) {
    const reversal = movement.movement_type === "out" ? Number(movement.quantity) : -Number(movement.quantity);
    const { data: art } = await ctx.admin
      .from("billing_articles")
      .select("stock_quantity")
      .eq("id", movement.article_id)
      .single();
    const current = Number(art?.stock_quantity ?? 0);
    await ctx.admin
      .from("billing_articles")
      .update({ stock_quantity: current + reversal })
      .eq("id", movement.article_id);
  }

  revalidatePath("/admin/facturation/stock");
  revalidatePath("/admin/facturation/articles");
  return NextResponse.json({ ok: true });
}
