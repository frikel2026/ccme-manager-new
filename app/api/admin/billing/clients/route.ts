import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const id = searchParams.get("id");
  const full = searchParams.get("full") === "true";
  const status = searchParams.get("status");

  if (id) {
    const { data, error } = await ctx.admin
      .from("clients")
      .select("*")
      .eq("id", id)
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, client: data });
  }

  const selectFields = full
    ? "*"
    : "id, name, raison_sociale, email, telephone, ice, if_fiscal, rc, cnss, adresse, ville, statut_client, has_active_billing, honoraires_mensuels, billing_frequency, client_code, forme_juridique, tp";

  let query = ctx.admin
    .from("clients")
    .select(selectFields)
    .order("raison_sociale")
    .limit(full ? 1000 : 50);

  if (q.trim()) {
    query = query.or(`raison_sociale.ilike.%${q.trim()}%,name.ilike.%${q.trim()}%,ice.ilike.%${q.trim()}%,client_code.ilike.%${q.trim()}%,if_fiscal.ilike.%${q.trim()}%`);
  }

  if (status) {
    query = query.eq("statut_client", status);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, clients: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();

  if (!body.raison_sociale && !body.company_name) {
    return NextResponse.json({ error: "Raison sociale / company_name est obligatoire" }, { status: 400 });
  }

  const payload: Record<string, unknown> = {
    raison_sociale: body.raison_sociale || body.company_name,
    name: body.raison_sociale || body.company_name,
    statut_client: body.statut_client || "Actif",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const textFields = [
    "client_code", "trade_name", "forme_juridique", "activite", "adresse",
    "postal_code", "ville", "country", "telephone", "whatsapp", "email", "fax",
    "website", "notes", "ice", "if_fiscal", "rc", "rc_city", "tp", "cnss",
    "anapec_number", "gerant", "legal_representative_cin",
    "legal_representative_phone", "legal_representative_email",
    "regime_fiscal", "regime_tva", "periodicite_tva", "income_tax_regime",
    "corporate_tax_regime", "balance_sheet_regime", "cloture_exercice",
    "accounting_software", "chart_of_accounts_type", "accounting_frequency",
    "document_collection_method", "fiscal_year_start", "fiscal_year_end",
  ];

  for (const field of textFields) {
    if (body[field] !== undefined && body[field] !== null && body[field] !== "") {
      payload[field] = String(body[field]).trim();
    }
  }

  const boolFields = [
    "is_individual", "is_subject_to_vat", "is_subject_to_is", "is_subject_to_ir",
    "is_subject_to_cnss", "is_subject_to_anapec", "is_subject_to_wht",
    "is_subject_to_local_taxes",
  ];
  for (const field of boolFields) {
    if (body[field] !== undefined) {
      payload[field] = Boolean(body[field]);
    }
  }

  if (body.incorporation_date) payload.incorporation_date = body.incorporation_date;
  if (body.accounting_start_date) payload.accounting_start_date = body.accounting_start_date;
  if (body.assigned_accountant_id) payload.assigned_accountant_id = body.assigned_accountant_id;
  if (body.assigned_manager_id) payload.assigned_manager_id = body.assigned_manager_id;
  if (body.assigned_reviewer_id) payload.assigned_reviewer_id = body.assigned_reviewer_id;
  if (body.honoraires_mensuels !== undefined) payload.honoraires_mensuels = Number(body.honoraires_mensuels);

  const { data, error } = await ctx.admin
    .from("clients")
    .insert(payload)
    .select("id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePath("/admin/clients");
  return NextResponse.json({ ok: true, id: data?.id });
}

export async function PATCH(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "id requis" }, { status: 400 });
  }

  const { id, ...updates } = body;

  if (updates.raison_sociale) {
    updates.name = updates.raison_sociale;
  }
  updates.updated_at = new Date().toISOString();

  const { error } = await ctx.admin
    .from("clients")
    .update(updates)
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  revalidatePath("/admin/clients");
  revalidatePath(`/admin/clients/${id}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const action = searchParams.get("action") || "archive";

  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });

  if (action === "archive") {
    const { error } = await ctx.admin
      .from("clients")
      .update({ statut_client: "Archivé", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else if (action === "reactivate") {
    const { error } = await ctx.admin
      .from("clients")
      .update({ statut_client: "Actif", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidatePath("/admin/clients");
  return NextResponse.json({ ok: true });
}
