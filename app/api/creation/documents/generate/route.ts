import { NextResponse } from "next/server";
import { buildClauseVariablesForTemplate } from "@/lib/legal-erp/clause-engine";
import { resolveLegalFormCode } from "@/lib/legal-erp/resolve-context";
import {
  buildDocxContentDisposition,
  generateDocxFromTemplate,
} from "@/lib/templates/generate-docx";
import { assertDocxZipBuffer } from "@/lib/templates/decode-bytea";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

type GenerateBody = {
  templateId: string;
  variables: Record<string, string>;
  outputFileName?: string;
  preview?: boolean;
  legalFormCode?: string;
  operationCode?: string;
  operationSubtypeCode?: string | null;
  selectedClauseCodes?: string[];
};

function jsonError(message: string, status: number, details?: unknown) {
  const payload: Record<string, unknown> = { error: message };
  if (process.env.NODE_ENV === "development" && details !== undefined) {
    payload.details = details;
  }
  return NextResponse.json(payload, { status });
}

/** POST /api/creation/documents/generate — génération DOCX binaire (parcours création) */
export async function POST(request: Request) {
  try {
    if (!isSupabaseAdminConfigured()) {
      return jsonError(
        "Supabase non configuré (SUPABASE_SERVICE_ROLE_KEY requis côté serveur).",
        503
      );
    }

    let body: GenerateBody;
    try {
      body = (await request.json()) as GenerateBody;
    } catch {
      return jsonError("Corps JSON invalide.", 400);
    }

    const {
      templateId,
      variables,
      outputFileName,
      preview,
      legalFormCode: legalFormRaw,
      operationCode = "constitution",
      operationSubtypeCode = null,
      selectedClauseCodes = [],
    } = body;

    if (!templateId?.trim()) {
      return jsonError("templateId est requis.", 400);
    }
    if (!variables || typeof variables !== "object") {
      return jsonError("variables est requis (objet).", 400);
    }

    const admin = createAdminClient();

    const { data: template, error: templateError } = await admin
      .from("document_templates")
      .select("id, file_name, title, file_data, mime_type, organization_id")
      .eq("id", templateId)
      .eq("organization_id", DEFAULT_ORG_ID)
      .single();

    if (templateError || !template) {
      return jsonError("Modèle introuvable.", 404, templateError);
    }

    if (!template.file_data) {
      return jsonError("Le modèle ne contient pas de fichier binaire.", 422);
    }

    const legalFormCode = resolveLegalFormCode(
      legalFormRaw ?? "sarl",
      (variables.governance_mode as "conseil-administration" | "directoire-surveillance" | "") ?? ""
    );

    const clauseVars = await buildClauseVariablesForTemplate(admin, templateId, {
      legalFormCode,
      operationCode,
      operationSubtypeCode,
      selectedClauseCodes,
      baseVariables: variables,
    });

    const mergedVariables = { ...variables, ...clauseVars };

    const { buffer, warnings, usedOriginalTemplate } = generateDocxFromTemplate(
      template.file_data,
      mergedVariables,
      template.file_name ?? "template"
    );

    assertDocxZipBuffer(buffer, "réponse DOCX");

    const safeName =
      (outputFileName?.trim() || template.file_name || "document.docx").replace(
        /[^\w.\- ]+/g,
        "_"
      ) || "document.docx";

    const disposition = buildDocxContentDisposition(safeName, preview === true);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": DOCX_MIME,
        "Content-Disposition": disposition,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "no-store",
        "X-Docx-Used-Original": usedOriginalTemplate ? "1" : "0",
        "X-Merge-Warnings": warnings.length ? JSON.stringify(warnings) : "",
      },
    });
  } catch (e) {
    return jsonError(
      e instanceof Error ? e.message : "Erreur serveur",
      500,
      e
    );
  }
}
