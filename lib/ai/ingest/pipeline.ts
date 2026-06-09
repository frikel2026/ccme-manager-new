import { createHash } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getCopilotOrganizationId } from "../copilot-config";
import { generateEmbedding } from "../embeddings";
import {
  canIngestDocuments,
  type CopilotActor,
} from "../permissions";
import type {
  AiDocumentStatus,
  IngestDocumentInput,
  IngestDocumentResult,
} from "../types";
import { chunkText } from "./chunk-text";
import { extractText } from "./extract-text";

export class IngestPermissionError extends Error {
  constructor() {
    super("Ingestion réservée aux rôles super_admin, admin et manager.");
    this.name = "IngestPermissionError";
  }
}

function contentHash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function resolveStatus(input: IngestDocumentInput, actor: CopilotActor): AiDocumentStatus {
  if (input.status) return input.status;
  if (input.autoValidate && canIngestDocuments(actor.role)) return "validated";
  return "draft";
}

async function startJob(
  admin: SupabaseClient,
  organizationId: string,
  documentId: string | null
): Promise<string> {
  const { data, error } = await admin
    .from("ai_ingestion_jobs")
    .insert({
      organization_id: organizationId,
      document_id: documentId,
      status: "processing",
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(`ai_ingestion_jobs : ${error?.message ?? "insertion impossible"}`);
  }
  return data.id as string;
}

async function finishJob(
  admin: SupabaseClient,
  jobId: string,
  patch: { status: "done" | "failed"; error_message?: string; document_id?: string }
): Promise<void> {
  await admin
    .from("ai_ingestion_jobs")
    .update({
      status: patch.status,
      error_message: patch.error_message ?? null,
      document_id: patch.document_id ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", jobId);
}

/**
 * Pipeline ingestion Phase 1 : extract → document → chunks → embeddings.
 */
export async function ingestDocument(
  admin: SupabaseClient,
  actor: CopilotActor,
  input: IngestDocumentInput
): Promise<IngestDocumentResult> {
  if (!canIngestDocuments(actor.role)) {
    throw new IngestPermissionError();
  }

  const organizationId = getCopilotOrganizationId();
  const extracted = await extractText({
    text: input.text,
    buffer: input.buffer,
    mimeType: input.mimeType,
    fileName: input.fileName,
  });

  if (!extracted.text.trim()) {
    throw new Error("Le document ne contient pas de texte extractible.");
  }

  const hash = contentHash(extracted.text);
  const status = resolveStatus(input, actor);
  const sourceType = input.sourceType ?? (input.buffer ? "upload" : "manual");

  const { data: existing } = await admin
    .from("ai_documents")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("content_hash", hash)
    .eq("source_type", sourceType)
    .maybeSingle();

  let documentId: string;
  if (existing?.id) {
    documentId = existing.id as string;
    await admin.from("ai_document_chunks").delete().eq("document_id", documentId);
    await admin
      .from("ai_documents")
      .update({
        title: input.title,
        status,
        domain: input.domain ?? "general",
        mime_type: extracted.mimeType,
        file_name: input.fileName ?? null,
        source_id: input.sourceId ?? null,
        source_url: input.sourceUrl ?? null,
        version: input.version ?? null,
        effective_date: input.effectiveDate ?? null,
        allowed_roles: input.allowedRoles ?? [],
        content_hash: hash,
        updated_at: new Date().toISOString(),
        validated_at: status === "validated" ? new Date().toISOString() : null,
        validated_by: status === "validated" ? actor.userId : null,
      })
      .eq("id", documentId);
  } else {
    const { data: inserted, error: insertError } = await admin
      .from("ai_documents")
      .insert({
        organization_id: organizationId,
        title: input.title,
        source_type: sourceType,
        source_id: input.sourceId ?? null,
        source_url: input.sourceUrl ?? null,
        file_name: input.fileName ?? null,
        mime_type: extracted.mimeType,
        domain: input.domain ?? "general",
        version: input.version ?? null,
        status,
        allowed_roles: input.allowedRoles ?? [],
        content_hash: hash,
        effective_date: input.effectiveDate ?? null,
        validated_at: status === "validated" ? new Date().toISOString() : null,
        validated_by: status === "validated" ? actor.userId : null,
      })
      .select("id")
      .single();

    if (insertError || !inserted?.id) {
      throw new Error(`ai_documents : ${insertError?.message ?? "insertion impossible"}`);
    }
    documentId = inserted.id as string;
  }

  const jobId = await startJob(admin, organizationId, documentId);

  try {
    const chunks = chunkText(extracted.text);
    if (!chunks.length) {
      throw new Error("Aucun passage textuel produit après découpage.");
    }

    for (const chunk of chunks) {
      const embedding = await generateEmbedding(chunk.content);
      const { error: chunkError } = await admin.from("ai_document_chunks").insert({
        organization_id: organizationId,
        document_id: documentId,
        chunk_index: chunk.chunkIndex,
        content: chunk.content,
        token_count: chunk.tokenCount,
        embedding,
        section_title: chunk.sectionTitle,
        page_number: chunk.pageNumber,
      });
      if (chunkError) {
        throw new Error(`ai_document_chunks : ${chunkError.message}`);
      }
    }

    await finishJob(admin, jobId, { status: "done", document_id: documentId });

    return {
      documentId,
      jobId,
      chunkCount: chunks.length,
      contentHash: hash,
      status,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur ingestion";
    await finishJob(admin, jobId, { status: "failed", error_message: message, document_id: documentId });
    throw e;
  }
}
