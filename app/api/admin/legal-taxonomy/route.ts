import { NextResponse } from "next/server";
import { canManageUsers } from "@/lib/auth/staff-roles";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { operationSubtypesByOperation } from "@/lib/legal-erp/taxonomy";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";

function jsonError(message: string, status: number, details?: unknown) {
  const payload: Record<string, unknown> = { error: message };
  if (process.env.NODE_ENV === "development" && details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

/** GET /api/admin/legal-taxonomy — formes, opérations, sous-types */
export async function GET() {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError("Supabase non configuré.", 503);
    }

    const session = await getStaffSessionFromRequest();
    if (!session) {
      return jsonError("Authentification requise.", 401);
    }

    const admin = createAdminClient();

    const [formsRes, opsRes, subtypesRes] = await Promise.all([
      admin.from("legal_forms").select("code, label, is_active").eq("is_active", true).order("label"),
      admin
        .from("legal_operations")
        .select("code, label, family, is_active")
        .eq("is_active", true)
        .order("label"),
      admin
        .from("legal_operation_subtypes")
        .select("code, label, is_active, operation_id, legal_operations(code)")
        .eq("is_active", true)
        .order("label"),
    ]);

    const forms = formsRes.data ?? [];
    const operations = opsRes.data ?? [];
    let subtypes =
      subtypesRes.data?.map((s) => ({
        code: s.code,
        label: s.label,
        operationCode:
          (s.legal_operations as { code?: string } | null)?.code ?? "",
      })) ?? [];

    if (subtypes.length === 0) {
      subtypes = Object.entries(operationSubtypesByOperation).flatMap(
        ([operationCode, list]) =>
          list.map((item) => ({
            code: item.code,
            label: item.label,
            operationCode,
          }))
      );
    }

    return NextResponse.json({
      ok: true,
      legalForms: forms,
      operations,
      operationSubtypes: subtypes,
      canManageMappings: canManageUsers(session.role),
    });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
