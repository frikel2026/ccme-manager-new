import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";
import { encrypt, decrypt } from "@/lib/billing/crypto";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const credentialId = searchParams.get("id");
  const reveal = searchParams.get("reveal") === "true";

  if (credentialId && reveal) {
    const { data, error } = await ctx.admin
      .from("client_portal_credentials")
      .select("*")
      .eq("id", credentialId)
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Credential introuvable" }, { status: 404 });

    let password = "";
    try {
      if (data.password_encrypted) {
        password = decrypt(data.password_encrypted);
      }
    } catch {
      password = "[ERREUR DECRYPTAGE]";
    }

    await ctx.admin.from("credential_audit_logs").insert({
      client_id: data.client_id,
      credential_id: data.id,
      action: "viewed",
      performed_by: ctx.session.userId,
    });

    return NextResponse.json({
      ok: true,
      credential: { ...data, password_decrypted: password, password_encrypted: undefined },
    });
  }

  if (clientId) {
    const { data, error } = await ctx.admin
      .from("client_portal_credentials")
      .select("id, client_id, portal_type, login, password_hint, portal_url, notes, authorization_confirmed, last_verified_at, created_at, updated_at")
      .eq("client_id", clientId)
      .order("portal_type");

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, credentials: data || [] });
  }

  return NextResponse.json({ error: "client_id requis" }, { status: 400 });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.client_id || !body.portal_type) {
    return NextResponse.json({ error: "client_id et portal_type requis" }, { status: 400 });
  }

  const payload: Record<string, unknown> = {
    client_id: body.client_id,
    portal_type: body.portal_type,
    login: body.login || null,
    password_hint: body.password_hint || null,
    portal_url: body.portal_url || null,
    notes: body.notes || null,
    authorization_confirmed: body.authorization_confirmed || false,
    authorization_date: body.authorization_date || null,
    created_by: ctx.session.userId,
  };

  if (body.password) {
    payload.password_encrypted = encrypt(body.password);
  }

  const { data, error } = await ctx.admin
    .from("client_portal_credentials")
    .insert(payload)
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await ctx.admin.from("credential_audit_logs").insert({
    client_id: body.client_id,
    credential_id: data?.id,
    action: "created",
    performed_by: ctx.session.userId,
  });

  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {
    updated_by: ctx.session.userId,
    last_updated_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (body.login !== undefined) updates.login = body.login;
  if (body.password) updates.password_encrypted = encrypt(body.password);
  if (body.password_hint !== undefined) updates.password_hint = body.password_hint;
  if (body.portal_url !== undefined) updates.portal_url = body.portal_url;
  if (body.notes !== undefined) updates.notes = body.notes;
  if (body.authorization_confirmed !== undefined) updates.authorization_confirmed = body.authorization_confirmed;
  if (body.authorization_date !== undefined) updates.authorization_date = body.authorization_date;

  const { error } = await ctx.admin
    .from("client_portal_credentials")
    .update(updates)
    .eq("id", body.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { data: cred } = await ctx.admin
    .from("client_portal_credentials")
    .select("client_id")
    .eq("id", body.id)
    .single();

  await ctx.admin.from("credential_audit_logs").insert({
    client_id: cred?.client_id,
    credential_id: body.id,
    action: "updated",
    performed_by: ctx.session.userId,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { data: cred } = await ctx.admin
    .from("client_portal_credentials")
    .select("client_id")
    .eq("id", id)
    .single();

  await ctx.admin.from("credential_audit_logs").insert({
    client_id: cred?.client_id,
    credential_id: id,
    action: "deleted",
    performed_by: ctx.session.userId,
  });

  const { error } = await ctx.admin
    .from("client_portal_credentials")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
