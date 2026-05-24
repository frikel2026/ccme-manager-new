import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("company_settings")
    .select("*")
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, settings: data ?? null });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;
  const body = await request.json();

  const { data: existing } = await ctx.admin
    .from("company_settings")
    .select("id")
    .limit(1)
    .single();

  if (existing) {
    const { error } = await ctx.admin
      .from("company_settings")
      .update({ ...body, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await ctx.admin
      .from("company_settings")
      .insert(body);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/admin/facturation");
  return NextResponse.json({ ok: true });
}
