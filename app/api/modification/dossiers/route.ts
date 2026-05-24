/**
 * POST /api/modification/dossiers
 *
 * Crée un dossier de modification dans public.legal_dossiers,
 * enregistre chaque modification sélectionnée dans public.legal_dossier_modifications,
 * et initialise la checklist via public.build_dossier_checklist(id).
 *
 * Toutes les opérations utilisent la service role key côté serveur uniquement.
 */

import { NextResponse } from "next/server";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { ModificationInput } from "@/lib/modification-engine/types";
import { toLegalFormCode } from "@/lib/legal-erp/legal-form-map";
import type { GovernanceMode, LegalFormSlug } from "@/lib/creation-entreprise/types";

export const runtime = "nodejs";

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

function jsonError(message: string, status: number, details?: unknown) {
  const payload: Record<string, unknown> = { error: message };
  if (process.env.NODE_ENV === "development" && details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

type CreateBody = {
  dossierRef: string;
  modifications: Array<{
    code: string;
    subtypeCode?: string | null;
    label?: string;
    isPrimary?: boolean;
    variables?: Record<string, string>;
    selectedClauseCodes?: string[];
  }>;
  legalForm: LegalFormSlug;
  governanceMode?: GovernanceMode | "";
  company: {
    denomination: string;
    rcNumber?: string;
    ice?: string;
    siege?: string;
  };
  contact: {
    fullName: string;
    email: string;
    phone?: string;
  };
};

export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré (SUPABASE_SERVICE_ROLE_KEY requis côté serveur).",
        503
      );
    }

    const body = (await request.json()) as CreateBody;

    if (!body.dossierRef) {
      return jsonError("Référence dossier manquante.", 400);
    }
    if (!Array.isArray(body.modifications) || body.modifications.length === 0) {
      return jsonError("Au moins une modification est requise.", 400);
    }
    if (!body.company?.denomination) {
      return jsonError("Dénomination sociale obligatoire.", 400);
    }
    if (!body.contact?.email || !body.contact?.fullName) {
      return jsonError("Coordonnées du demandeur incomplètes.", 400);
    }

    const legalFormCode = toLegalFormCode(body.legalForm, body.governanceMode) || body.legalForm;
    const isMixed = body.modifications.length > 1;
    const primaryMod = body.modifications.find((m) => m.isPrimary) ?? body.modifications[0];
    const dossierTitle = isMixed
      ? `Modification mixte (${body.modifications.map((m) => m.label ?? m.code).join(" + ")}) — ${body.company.denomination}`
      : `${primaryMod.label ?? primaryMod.code} — ${body.company.denomination}`;

    const admin = createAdminClient();

    // 1. Client (chercher ou créer un prospect)
    let clientId: string | null = null;
    const { data: existingClient } = await admin
      .from("clients")
      .select("id")
      .eq("organization_id", DEFAULT_ORG_ID)
      .ilike("name", body.company.denomination)
      .maybeSingle();

    if (existingClient?.id) {
      clientId = existingClient.id;
    } else {
      const { data: createdClient, error: clientErr } = await admin
        .from("clients")
        .insert({
          organization_id: DEFAULT_ORG_ID,
          name: body.company.denomination,
          legal_form_code: legalFormCode || null,
          rc_number: body.company.rcNumber || null,
          ice: body.company.ice || null,
          address: body.company.siege || null,
          contact_name: body.contact.fullName,
          contact_email: body.contact.email,
          contact_phone: body.contact.phone || null,
          status: "prospect",
          metadata: { source: "public_modification_form" },
        })
        .select("id")
        .single();
      if (clientErr) {
        return jsonError("Création du client échouée.", 500, clientErr);
      }
      clientId = createdClient?.id ?? null;
    }

    // 2. Dossier legal_dossiers
    const { data: dossier, error: dossierErr } = await admin
      .from("legal_dossiers")
      .insert({
        organization_id: DEFAULT_ORG_ID,
        client_id: clientId,
        dossier_ref: body.dossierRef,
        dossier_type: "modification",
        legal_form_code: legalFormCode || null,
        company_name: body.company.denomination,
        status: "demande",
        is_mixed_modification: isMixed,
        metadata: {
          contact: body.contact,
          company: body.company,
          governance_mode: body.governanceMode ?? null,
        },
      })
      .select("id")
      .single();

    if (dossierErr || !dossier?.id) {
      return jsonError("Création du dossier légal échouée.", 500, dossierErr);
    }

    // 3. Enregistrer chaque modification sélectionnée
    const modsToInsert = body.modifications.map((m, i) => ({
      dossier_id: dossier.id,
      modification_code: m.code,
      modification_subtype_code: m.subtypeCode ?? null,
      label: m.label ?? null,
      is_primary: m.isPrimary ?? i === 0,
      generation_order: (i + 1) * 100,
      variables: m.variables ?? {},
      selected_clauses: m.selectedClauseCodes ?? [],
    }));

    const { error: modsErr } = await admin
      .from("legal_dossier_modifications")
      .insert(modsToInsert);

    if (modsErr) {
      console.warn("[modification/dossiers] insert mods failed:", modsErr);
    }

    // 4. Construire la checklist fusionnée via la fonction SQL
    const { error: checklistErr } = await admin.rpc("build_dossier_checklist", {
      p_dossier_id: dossier.id,
    });
    if (checklistErr && process.env.NODE_ENV === "development") {
      console.warn("[modification/dossiers] build_dossier_checklist:", checklistErr);
    }

    // 5. Aussi créer une entrée dans public.dossiers pour la visibilité back-office
    await admin.from("dossiers").insert({
      organization_id: DEFAULT_ORG_ID,
      reference: body.dossierRef,
      client_id: clientId,
      title: dossierTitle,
      operation_code: primaryMod.code,
      operation_subtype_code: primaryMod.subtypeCode ?? null,
      legal_form_code: legalFormCode || null,
      status: "open",
      operation_family: "modification",
      submitted_by_email: body.contact.email,
      source: "public_form",
      metadata: {
        legal_dossier_id: dossier.id,
        is_mixed: isMixed,
        modifications: body.modifications.map((m) => ({
          code: m.code,
          subtypeCode: m.subtypeCode,
        })),
      },
    });

    return NextResponse.json({
      ok: true,
      dossierId: dossier.id,
      dossierRef: body.dossierRef,
      isMixed,
      modifications: body.modifications.map((m) => ({
        code: m.code,
        subtypeCode: m.subtypeCode ?? null,
      })),
    });
  } catch (e) {
    return jsonError(e instanceof Error ? e.message : "Erreur serveur", 500, e);
  }
}
