import { NextResponse } from "next/server";
import type { GovernanceMode } from "@/lib/creation-entreprise/types";
import { resolveLegalFormCode } from "@/lib/legal-erp/resolve-context";
import { selectTemplatesForContext } from "@/lib/legal-erp/select-templates";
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

/**
 * GET /api/creation/templates
 * ?legal_form=sarl|sarl_au|...
 * &operation_type=constitution
 * &operation_subtype=different_tribunal
 * &selected_clauses=code1,code2
 */
export async function GET(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré (SUPABASE_SERVICE_ROLE_KEY requis côté serveur).",
        503
      );
    }

    const { searchParams } = new URL(request.url);
    const legalFormRaw = searchParams.get("legal_form")?.trim() ?? "sarl";
    const operationType =
      searchParams.get("operation_type")?.trim() ?? "constitution";
    const operationSubtype =
      searchParams.get("operation_subtype")?.trim() || null;
    const governanceMode = searchParams.get("governance_mode")?.trim() ?? "";
    const selectedClausesRaw = searchParams.get("selected_clauses")?.trim();
    const selectedClauseCodes = selectedClausesRaw
      ? selectedClausesRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const legalFormCode = resolveLegalFormCode(
      legalFormRaw,
      governanceMode as GovernanceMode | ""
    );

    const admin = createAdminClient();
    const selection = await selectTemplatesForContext(admin, {
      organizationId: DEFAULT_ORG_ID,
      legalFormCode,
      operationCode: operationType,
      operationSubtypeCode: operationSubtype,
      selectedClauseCodes,
    });

    return NextResponse.json({
      ok: true,
      selection,
      /** @deprecated utilisez selection.allDocuments */
      acts: selection.allDocuments.map((d) => ({
        definition: {
          key: d.documentType,
          label: d.documentLabel,
        },
        status: d.status,
        template: d.template,
        missingMessage: d.missingMessage,
        isRequired: d.isRequired,
        generationOrder: d.generationOrder,
        mappingId: d.mappingId,
      })),
    });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
