import { NextResponse } from "next/server";
import { verifyStaffApiAccess } from "@/lib/auth/verify-staff-api";
import { createClientFromRequest } from "@/lib/supabase/route-client";
import { generateDocxFromTemplate } from "@/lib/templates/generate-docx";
import { assertDocxZipBuffer } from "@/lib/templates/decode-bytea";

export const runtime = "nodejs";
export const maxDuration = 60;

type GenerateBody = {
  templateId: string;
  variables: Record<string, string>;
  dossierRef?: string;
  legalForm?: string;
  outputFileName?: string;
};

/**
 * POST /api/documents/generate
 *
 * Migration depuis route-generate-documents.js (Pages Router) :
 * - pages/api/...  →  app/api/documents/generate/route.ts
 * - export default handler  →  export async function POST(request)
 * - req.body  →  await request.json()
 * - res.status().json()  →  NextResponse.json(..., { status })
 * - require('./template-manager')  →  logique inline ou @/lib/templates/template-manager
 */
export async function POST(request: Request) {
  const startedAt = Date.now();

  try {
    const supabase = await createClientFromRequest(request);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentification requise. Connectez-vous ou envoyez Authorization: Bearer <token>." },
        { status: 401 }
      );
    }

    const staff = await verifyStaffApiAccess(supabase, user.id);

    if (!staff) {
      return NextResponse.json(
        { error: "Accès refusé : compte back-office actif requis." },
        { status: 403 }
      );
    }

    let body: GenerateBody;
    try {
      body = (await request.json()) as GenerateBody;
    } catch {
      return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
    }

    const { templateId, variables, dossierRef, legalForm, outputFileName } = body;

    if (!templateId?.trim()) {
      return NextResponse.json({ error: "templateId est requis" }, { status: 400 });
    }
    if (!variables || typeof variables !== "object") {
      return NextResponse.json({ error: "variables est requis (objet)" }, { status: 400 });
    }

    const { data: template, error: templateError } = await supabase
      .from("document_templates")
      .select("id, version, file_data, file_name, organization_id, slug, title")
      .eq("id", templateId)
      .eq("organization_id", staff.organizationId)
      .eq("is_deleted", false)
      .single();

    if (templateError || !template) {
      return NextResponse.json({ error: "Modèle introuvable" }, { status: 404 });
    }

    if (!template.file_data) {
      return NextResponse.json(
        { error: "Le modèle ne contient pas de fichier binaire" },
        { status: 422 }
      );
    }

    const { buffer, warnings } = generateDocxFromTemplate(
      template.file_data,
      variables,
      template.file_name ?? "template"
    );

    assertDocxZipBuffer(buffer, "document généré");

    const outputData = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    );

    const durationMs = Date.now() - startedAt;
    const safeName =
      outputFileName?.trim() ||
      `genere_${(template.file_name ?? "document").replace(/\s+/g, "_")}`;

    const { data: generated, error: insertError } = await supabase
      .from("generated_documents")
      .insert({
        organization_id: staff.organizationId,
        template_id: template.id,
        template_version: template.version ?? 1,
        dossier_ref: dossierRef ?? null,
        legal_form: legalForm ?? null,
        output_file_name: safeName,
        output_data: outputData,
        variables_snapshot: variables,
        generation_status: "success",
        generation_duration_ms: durationMs,
        requested_by: user.id,
        source_context: {
          api: "/api/documents/generate",
          templateSlug: template.slug,
          templateTitle: template.title,
          mergeWarnings: warnings,
        },
      })
      .select("id, output_file_name, variables_hash, created_at")
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      message: "Document généré et enregistré dans l'historique.",
      generatedDocumentId: generated?.id,
      outputFileName: generated?.output_file_name,
      variablesHash: generated?.variables_hash,
      durationMs,
      createdAt: generated?.created_at,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}

/** Optionnel : refuser les autres méthodes */
export async function GET() {
  return NextResponse.json(
    { error: "Utilisez POST avec templateId et variables" },
    { status: 405 }
  );
}
