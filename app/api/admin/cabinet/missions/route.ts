import { NextResponse } from "next/server";
import { requireStaffAdminApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const statut = searchParams.get("statut");

  let query = ctx.admin
    .from("lettres_mission")
    .select("*, clients(id, raison_sociale, name), mission_modeles(id, nom)")
    .order("created_at", { ascending: false });

  if (clientId) query = query.eq("client_id", clientId);
  if (statut) query = query.eq("statut", statut);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, missions: data || [] });
}

export async function POST(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.client_id || !body.type_mission || !body.date_debut) {
    return NextResponse.json(
      { error: "client_id, type_mission et date_debut sont requis" },
      { status: 400 }
    );
  }

  const year = new Date().getFullYear();
  const { count } = await ctx.admin
    .from("lettres_mission")
    .select("id", { count: "exact", head: true })
    .ilike("reference", `LM-${year}-%`);

  const seq = String((count || 0) + 1).padStart(4, "0");
  const reference = `LM-${year}-${seq}`;

  const payload = {
    reference,
    client_id: body.client_id,
    type_mission: body.type_mission,
    modele_id: body.modele_id || null,
    date_debut: body.date_debut,
    date_fin: body.date_fin || null,
    tacite_reconduction: body.tacite_reconduction ?? true,
    montant_honoraires_ht: body.montant_honoraires_ht || null,
    tva_rate: body.tva_rate ?? 20.0,
    statut: "brouillon",
    statut_signature: "non_signe",
    contenu_json: body.contenu_json || {},
    notes: body.notes || null,
    signataire_cabinet: body.signataire_cabinet || null,
    signataire_client: body.signataire_client || null,
    created_by: ctx.session.userId,
  };

  const { data, error } = await ctx.admin
    .from("lettres_mission")
    .insert(payload)
    .select("id, reference")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, mission: data });
}

export async function PATCH(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { id, ...updates } = body;
  updates.updated_at = new Date().toISOString();

  const { data, error } = await ctx.admin
    .from("lettres_mission")
    .update(updates)
    .eq("id", id)
    .select("id, reference, statut")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, mission: data });
}

export async function DELETE(request: Request) {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx.error;

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  const { error } = await ctx.admin
    .from("lettres_mission")
    .delete()
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
