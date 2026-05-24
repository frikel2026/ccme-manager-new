import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const status = searchParams.get("status");

  let query = ctx.admin
    .from("client_notifications")
    .select("*, clients(id, raison_sociale, name)")
    .order("created_at", { ascending: false })
    .limit(200);

  if (clientId) query = query.eq("client_id", clientId);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, notifications: data || [] });
}

export async function POST(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.client_id || !body.title) {
    return NextResponse.json({ error: "client_id et title requis" }, { status: 400 });
  }

  const { data, error } = await ctx.admin
    .from("client_notifications")
    .insert({
      client_id: body.client_id,
      notification_type: body.notification_type || "other",
      title: body.title,
      message: body.message || null,
      status: "pending",
      priority: body.priority || "normal",
      due_date: body.due_date || null,
      assigned_to: body.assigned_to || null,
      created_by: ctx.session.userId,
    })
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;
  updates.updated_at = new Date().toISOString();

  const { error } = await ctx.admin
    .from("client_notifications")
    .update(updates)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin
    .from("client_notifications")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
