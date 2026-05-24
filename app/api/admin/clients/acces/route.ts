import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";
import { encrypt, decrypt } from "@/lib/crypto/encrypt";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const id = searchParams.get("id");
  const reveal = searchParams.get("reveal");

  if (reveal === "true" && id) {
    const { data, error } = await ctx.admin
      .from("client_acces")
      .select("password_encrypted")
      .eq("id", id)
      .single();

    if (error)
      return NextResponse.json({ error: error.message }, { status: 500 });

    const password = data?.password_encrypted
      ? decrypt(data.password_encrypted)
      : "";

    return NextResponse.json({ ok: true, password });
  }

  if (!clientId)
    return NextResponse.json({ error: "client_id requis" }, { status: 400 });

  const { data, error } = await ctx.admin
    .from("client_acces")
    .select("*")
    .eq("client_id", clientId)
    .order("plateforme");

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  const safe = (data || []).map((row) => ({
    ...row,
    password_encrypted: row.password_encrypted ? "••••••••" : null,
  }));

  return NextResponse.json({ ok: true, acces: safe });
}

export async function POST(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.client_id || !body.plateforme || !body.login) {
    return NextResponse.json(
      { error: "client_id, plateforme et login sont requis" },
      { status: 400 }
    );
  }

  const record: Record<string, unknown> = {
    client_id: body.client_id,
    plateforme: body.plateforme,
    type_acces: body.type_acces || null,
    login: body.login,
    url: body.url || null,
    notes: body.notes || null,
    updated_at: new Date().toISOString(),
  };

  if (body.password) {
    record.password_encrypted = encrypt(body.password);
  }

  const { data, error } = await ctx.admin
    .from("client_acces")
    .upsert(
      body.id ? { id: body.id, ...record } : record,
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true, acces: data });
}

export async function DELETE(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id)
    return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin.from("client_acces").delete().eq("id", id);
  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
