import type { SupabaseClient } from "@supabase/supabase-js";
import { getCopilotConfig } from "./copilot-config";
import { generateEmbedding } from "./embeddings";
import {
  documentAllowedForRole,
  documentAllowedForUser,
  resolveCopilotOrganizationId,
  type CopilotActor,
} from "./permissions";
import type { AiDocumentDomain, RetrievalChunk } from "./types";

export type RetrievalOptions = {
  domain?: AiDocumentDomain | null;
  threshold?: number;
  count?: number;
};

type RpcRow = {
  document_id: string;
  chunk_id: string;
  title: string;
  content: string;
  source_url: string | null;
  version: string | null;
  section_title: string | null;
  page_number: number | null;
  domain: string;
  similarity: number;
};

type DocMeta = {
  id: string;
  title: string;
  source_url: string | null;
  version: string | null;
  domain: string;
  allowed_roles: string[] | null;
  allowed_user_ids: string[] | null;
};

type ChunkRow = {
  id: string;
  document_id: string;
  content: string;
  embedding: string | number[] | null;
  section_title: string | null;
  page_number: number | null;
};

function toSimilarity(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

function parseEmbedding(raw: string | number[] | null): number[] | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("[")) return null;
  try {
    const parsed = JSON.parse(trimmed) as number[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || !a.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (!normA || !normB) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function mapRpcRowToRetrievalChunk(row: RpcRow): RetrievalChunk {
  return {
    documentId: row.document_id,
    chunkId: row.chunk_id,
    title: row.title,
    content: row.content,
    sourceUrl: row.source_url,
    version: row.version,
    sectionTitle: row.section_title,
    pageNumber: row.page_number,
    domain: row.domain as AiDocumentDomain,
    similarity: toSimilarity(row.similarity),
  };
}

/**
 * Recherche vectorielle via RPC (client authentifié staff — RLS + auth.uid() actifs).
 */
export async function searchDocumentChunks(
  supabase: SupabaseClient,
  queryEmbedding: number[],
  options?: RetrievalOptions
): Promise<RetrievalChunk[]> {
  const config = getCopilotConfig();
  const { data, error } = await supabase.rpc("search_ai_document_chunks", {
    query_embedding: queryEmbedding,
    match_threshold: options?.threshold ?? config.minSimilarity,
    match_count: options?.count ?? config.maxRetrievalResults,
    filter_domain: options?.domain ?? null,
  });

  if (error) {
    throw new Error(`search_ai_document_chunks : ${error.message}`);
  }

  const rows = (data ?? []) as RpcRow[];
  return rows.map(mapRpcRowToRetrievalChunk);
}

/** Embedding + recherche (client session utilisateur). */
export async function retrieveDocumentChunks(
  supabase: SupabaseClient,
  queryText: string,
  options?: RetrievalOptions
): Promise<RetrievalChunk[]> {
  const embedding = await generateEmbedding(queryText);
  return searchDocumentChunks(supabase, embedding, options);
}

/**
 * Recherche via service role + garde applicative (org, rôle, domaine).
 * Fallback quand la RPC ne voit pas auth.uid() (routes admin).
 */
export async function retrieveDocumentChunksAsStaff(
  admin: SupabaseClient,
  actor: CopilotActor,
  queryText: string,
  options?: RetrievalOptions
): Promise<RetrievalChunk[]> {
  const config = getCopilotConfig();
  const orgId = resolveCopilotOrganizationId(actor);
  const threshold = options?.threshold ?? config.minSimilarity;
  const limit = options?.count ?? config.maxRetrievalResults;
  const queryEmbedding = await generateEmbedding(queryText);

  let docQuery = admin
    .from("ai_documents")
    .select("id, title, source_url, version, domain, allowed_roles, allowed_user_ids")
    .eq("organization_id", orgId)
    .eq("status", "validated");

  if (options?.domain) {
    docQuery = docQuery.eq("domain", options.domain);
  }

  const { data: docs, error: docError } = await docQuery;
  if (docError) {
    throw new Error(`ai_documents : ${docError.message}`);
  }

  const allowedDocs = ((docs ?? []) as DocMeta[]).filter(
    (doc) =>
      documentAllowedForRole(doc.allowed_roles ?? [], actor.role) &&
      documentAllowedForUser(doc.allowed_user_ids ?? [], actor.userId)
  );

  if (!allowedDocs.length) return [];

  const docMap = new Map(allowedDocs.map((d) => [d.id, d]));
  const docIds = allowedDocs.map((d) => d.id);

  const { data: chunks, error: chunkError } = await admin
    .from("ai_document_chunks")
    .select("id, document_id, content, embedding, section_title, page_number")
    .in("document_id", docIds);

  if (chunkError) {
    throw new Error(`ai_document_chunks : ${chunkError.message}`);
  }

  const ranked: RetrievalChunk[] = [];
  for (const row of (chunks ?? []) as ChunkRow[]) {
    const doc = docMap.get(row.document_id);
    if (!doc) continue;
    const vector = parseEmbedding(row.embedding);
    if (!vector) continue;
    const similarity = cosineSimilarity(queryEmbedding, vector);
    if (similarity < threshold) continue;
    ranked.push({
      documentId: row.document_id,
      chunkId: row.id,
      title: doc.title,
      content: row.content,
      sourceUrl: doc.source_url,
      version: doc.version,
      sectionTitle: row.section_title,
      pageNumber: row.page_number,
      domain: doc.domain as AiDocumentDomain,
      similarity,
    });
  }

  return ranked.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
}
