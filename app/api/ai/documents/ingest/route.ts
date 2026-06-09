import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";
import {
  mapCopilotApiError,
  parseAiDocumentDomain,
  requireCopilotStaffApi,
} from "@/lib/ai/api-route";
import { ingestDocument } from "@/lib/ai/ingest/pipeline";
import type { AiDocumentDomain, AiDocumentSourceType, IngestDocumentInput } from "@/lib/ai/types";

const SOURCE_TYPES = new Set<AiDocumentSourceType>([
  "manual",
  "upload",
  "ged",
  "legal_master",
  "document_template",
  "rag_legacy",
  "sharepoint",
]);

function parseSourceType(raw: unknown): AiDocumentSourceType | undefined {
  const value = String(raw ?? "").trim() as AiDocumentSourceType;
  return SOURCE_TYPES.has(value) ? value : undefined;
}

export const runtime = "nodejs";
export const maxDuration = 300;

type IngestJsonBody = {
  title?: string;
  text?: string;
  domain?: string;
  sourceType?: string;
  sourceId?: string;
  sourceUrl?: string;
  version?: string;
  autoValidate?: boolean;
  fileName?: string;
  mimeType?: string;
};

async function parseIngestRequest(request: Request): Promise<
  | { ok: true; input: IngestDocumentInput }
  | { ok: false; error: ReturnType<typeof apiError> }
> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();

    if (!title) {
      return { ok: false, error: apiError("Le titre est requis.", 400, "title_required") };
    }

    const domain = parseAiDocumentDomain(formData.get("domain"));
    const autoValidate = String(formData.get("autoValidate") ?? "true").toLowerCase() !== "false";

    if (file instanceof File && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      return {
        ok: true,
        input: {
          title,
          buffer,
          fileName: file.name,
          mimeType: file.type || null,
          domain: domain ?? undefined,
          autoValidate,
        },
      };
    }

    const text = String(formData.get("text") ?? "").trim();
    if (!text) {
      return { ok: false, error: apiError("Fichier ou texte requis.", 400, "content_required") };
    }

    return {
      ok: true,
      input: { title, text, domain: domain ?? undefined, autoValidate },
    };
  }

  const parsed = await parseJsonBody<IngestJsonBody>(request);
  if ("error" in parsed) {
    return { ok: false, error: parsed.error };
  }

  const title = String(parsed.data.title ?? "").trim();
  if (!title) {
    return { ok: false, error: apiError("Le titre est requis.", 400, "title_required") };
  }

  const domain = parseAiDocumentDomain(parsed.data.domain) as AiDocumentDomain | undefined;
  if (parsed.data.domain != null && parsed.data.domain !== "" && !domain) {
    return { ok: false, error: apiError("Domaine documentaire invalide.", 400, "invalid_domain") };
  }

  const text = String(parsed.data.text ?? "").trim();
  if (!text) {
    return { ok: false, error: apiError("Le champ text est requis (JSON).", 400, "content_required") };
  }

  return {
    ok: true,
    input: {
      title,
      text,
      domain,
      sourceType: parseSourceType(parsed.data.sourceType),
      sourceId: parsed.data.sourceId ?? null,
      sourceUrl: parsed.data.sourceUrl ?? null,
      version: parsed.data.version ?? null,
      autoValidate: parsed.data.autoValidate !== false,
      fileName: parsed.data.fileName ?? null,
      mimeType: parsed.data.mimeType ?? null,
    },
  };
}

export const POST = withApiHandler(async (request) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const payload = await parseIngestRequest(request);
  if (!payload.ok) return payload.error;

  try {
    const result = await ingestDocument(ctx.admin, ctx.actor, payload.input);
    return apiOk({ document: result });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});
