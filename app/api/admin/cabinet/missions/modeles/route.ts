import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET() {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { data, error } = await ctx.admin
    .from("mission_modeles")
    .select("*")
    .eq("is_actif", true)
    .order("nom");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, modeles: data || [] });
}

export async function POST(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.nom || !body.type_mission) {
    return NextResponse.json({ error: "nom et type_mission requis" }, { status: 400 });
  }

  const { data, error } = await ctx.admin
    .from("mission_modeles")
    .insert({
      nom: body.nom,
      type_mission: body.type_mission,
      contenu_defaut: body.contenu_defaut || {},
      honoraires_defaut: body.honoraires_defaut || null,
      is_actif: true,
    })
    .select("id, nom")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, modele: data });
}

export async function PATCH(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;
  const { error } = await ctx.admin
    .from("mission_modeles")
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
    .from("mission_modeles")
    .update({ is_actif: false })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
