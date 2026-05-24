import { NextResponse } from "next/server";
import { canManageUsers } from "@/lib/auth/staff-roles";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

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

async function requireAdminSession() {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return { error: jsonError("Authentification requise.", 401) as NextResponse };
  }
  if (!canManageUsers(session.role)) {
    return {
      error: jsonError(
        "Accès refusé : rôle super_admin ou admin requis.",
        403
      ) as NextResponse,
    };
  }
  return { session };
}

/** GET /api/admin/template-mappings?template_id= */
export async function GET(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError("Supabase non configuré.", 503);
    }

    const auth = await requireAdminSession();
    if ("error" in auth && auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const templateId = searchParams.get("template_id");

    const admin = createAdminClient();
    const orgId = auth.session!.organizationId ?? DEFAULT_ORG_ID;

    let query = admin
      .from("document_template_mappings")
      .select("*")
      .eq("organization_id", orgId)
      .order("generation_order", { ascending: true });

    if (templateId) {
      query = query.eq("template_id", templateId);
    }

    const { data, error } = await query;
    if (error) {
      return jsonError(error.message, 500, error);
    }

    return NextResponse.json({ ok: true, mappings: data ?? [] });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}

type MappingBody = {
  templateId: string;
  legalFormCode: string;
  operationCode: string;
  operationSubtypeCode?: string | null;
  documentType: string;
  isRequired?: boolean;
  generationOrder?: number;
  isActive?: boolean;
};

/** POST /api/admin/template-mappings — créer ou mettre à jour un mapping */
export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError("Supabase non configuré.", 503);
    }

    const auth = await requireAdminSession();
    if ("error" in auth && auth.error) return auth.error;

    let body: MappingBody;
    try {
      body = (await request.json()) as MappingBody;
    } catch {
      return jsonError("Corps JSON invalide.", 400);
    }

    const {
      templateId,
      legalFormCode,
      operationCode,
      operationSubtypeCode = null,
      documentType,
      isRequired = true,
      generationOrder = 100,
      isActive = true,
    } = body;

    if (!templateId || !legalFormCode || !operationCode || !documentType) {
      return jsonError(
        "templateId, legalFormCode, operationCode et documentType sont requis.",
        400
      );
    }

    const admin = createAdminClient();
    const orgId = auth.session!.organizationId ?? DEFAULT_ORG_ID;

    await admin
      .from("document_templates")
      .update({
        legal_form_code: legalFormCode,
        operation_code: operationCode,
        operation_subtype_code: operationSubtypeCode,
        document_type: documentType,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", templateId)
      .eq("organization_id", orgId);

    const { data: existing } = await admin
      .from("document_template_mappings")
      .select("id")
      .eq("organization_id", orgId)
      .eq("template_id", templateId)
      .eq("legal_form_code", legalFormCode)
      .eq("operation_code", operationCode)
      .eq("operation_subtype_code", operationSubtypeCode)
      .eq("document_type", documentType)
      .maybeSingle();

    const row = {
      organization_id: orgId,
      template_id: templateId,
      legal_form_code: legalFormCode,
      operation_code: operationCode,
      operation_subtype_code: operationSubtypeCode,
      document_type: documentType,
      is_required: isRequired,
      generation_order: generationOrder,
      is_active: isActive,
      updated_at: new Date().toISOString(),
    };

    if (existing?.id) {
      const { data, error } = await admin
        .from("document_template_mappings")
        .update(row)
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) return jsonError(error.message, 500, error);
      return NextResponse.json({ ok: true, mapping: data, updated: true });
    }

    const { data, error } = await admin
      .from("document_template_mappings")
      .insert(row)
      .select("*")
      .single();

    if (error) return jsonError(error.message, 500, error);
    return NextResponse.json({ ok: true, mapping: data, created: true }, { status: 201 });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
