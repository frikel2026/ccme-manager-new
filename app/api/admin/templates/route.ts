import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageUsers } from "@/lib/auth/staff-roles";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

const MAX_BYTES = 5 * 1024 * 1024;

function jsonError(message: string, status: number, details?: unknown) {
  const payload: Record<string, unknown> = { error: message };
  if (process.env.NODE_ENV === "development" && details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

function slugify(name: string): string {
  return name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** GET /api/admin/templates — list templates (server-side, service role) */
export async function GET() {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré. Ajoutez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local.",
        503
      );
    }

    const session = await getStaffSessionFromRequest();
    if (!session) {
      return jsonError("Authentification requise.", 401);
    }

    const admin = createAdminClient();
    const orgId = session.organizationId ?? DEFAULT_ORG_ID;

    const { data, error } = await admin
      .from("document_templates")
      .select(
        "id, organization_id, slug, file_name, title, mime_type, file_extension, file_size_bytes, file_sha256, operation_type, document_type, metadata, created_at, updated_at"
      )
      .eq("organization_id", orgId)
      .order("updated_at", { ascending: false });

    if (error) {
      return jsonError(error.message, 500, {
        code: error.code,
        hint: error.hint,
        details: error.details,
      });
    }

    return NextResponse.json({ ok: true, templates: data ?? [] });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}

/** POST /api/admin/templates — upload .docx (server-side, service role) */
export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré. Ajoutez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY dans .env.local.",
        503
      );
    }

    const session = await getStaffSessionFromRequest();
    if (!session) {
      return jsonError("Authentification requise.", 401);
    }

    if (!canManageUsers(session.role)) {
      return jsonError(
        "Accès refusé : rôle super_admin ou admin requis.",
        403
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    if (!contentType.includes("multipart/form-data")) {
      return jsonError(
        "Content-Type multipart/form-data attendu.",
        400
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (e) {
      return jsonError(
        "Corps multipart invalide.",
        400,
        e instanceof Error ? e.message : e
      );
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return jsonError("Champ 'file' manquant.", 400);
    }

    if (file.size === 0) {
      return jsonError("Fichier vide.", 400);
    }

    if (file.size > MAX_BYTES) {
      return jsonError("Fichier trop volumineux (max 5 Mo).", 413);
    }

    const fileName = file.name || "document.docx";
    const extension = fileName.toLowerCase().endsWith(".doc") ? "doc" : "docx";

    const titleField = String(formData.get("title") ?? "").trim();
    const operationType = String(formData.get("operation_type") ?? "constitution").trim();
    const documentType = String(formData.get("document_type") ?? "autre").trim();
    const baseSlug = slugify(fileName) || "modele";
    const slug = `tpl-${baseSlug}-${Date.now()}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    const admin = createAdminClient();
    const orgId = session.organizationId ?? DEFAULT_ORG_ID;

    const { data, error } = await admin
      .from("document_templates")
      .insert({
        organization_id: orgId,
        slug,
        file_name: fileName,
        title: titleField || fileName.replace(/\.[^.]+$/, ""),
        file_extension: extension,
        file_data: buffer,
        mime_type:
          extension === "doc"
            ? "application/msword"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        operation_type: operationType,
        document_type: documentType,
        metadata: {},
      })
      .select(
        "id, slug, file_name, title, file_extension, file_size_bytes, operation_type, document_type, metadata, created_at, updated_at"
      )
      .single();

    if (error) {
      return jsonError(error.message, 500, {
        code: error.code,
        hint: error.hint,
        details: error.details,
      });
    }

    return NextResponse.json(
      { ok: true, template: data, message: `Modèle « ${fileName} » importé.` },
      { status: 201 }
    );
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
