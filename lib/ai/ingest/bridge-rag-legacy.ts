import type { SupabaseClient } from "@supabase/supabase-js";
import type { CopilotActor } from "../permissions";
import type { AiDocumentDomain, IngestDocumentResult } from "../types";
import { ingestDocument } from "./pipeline";

type RagCgiRow = {
  source: string;
  article: string;
  content: string;
};

type RagJuridiqueRow = {
  source: string;
  article: string;
  categorie: string;
  content: string;
};

export type BridgeRagLegacyOptions = {
  includeCgi?: boolean;
  includeJuridique?: boolean;
  autoValidate?: boolean;
  limitPerTable?: number;
};

export type BridgeRagLegacyResult = {
  imported: number;
  skipped: number;
  results: IngestDocumentResult[];
  errors: Array<{ key: string; message: string }>;
};

function docKey(source: string, article: string, suffix = ""): string {
  return `${source}::${article}${suffix ? `::${suffix}` : ""}`;
}

/**
 * Pont optionnel rag_cgi / rag_juridique → ai_documents (source_type rag_legacy).
 */
export async function bridgeRagLegacyToAiDocuments(
  admin: SupabaseClient,
  actor: CopilotActor,
  options?: BridgeRagLegacyOptions
): Promise<BridgeRagLegacyResult> {
  const includeCgi = options?.includeCgi !== false;
  const includeJuridique = options?.includeJuridique !== false;
  const limit = options?.limitPerTable ?? 500;
  const autoValidate = options?.autoValidate !== false;

  const results: IngestDocumentResult[] = [];
  const errors: Array<{ key: string; message: string }> = [];
  let skipped = 0;

  const ingestRow = async (
    title: string,
    text: string,
    domain: AiDocumentDomain,
    sourceId: string
  ) => {
    try {
      const result = await ingestDocument(admin, actor, {
        title,
        text,
        domain,
        sourceType: "rag_legacy",
        sourceId,
        version: "legacy",
        autoValidate,
      });
      results.push(result);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (message.includes("duplicate") || message.includes("content_hash")) {
        skipped++;
        return;
      }
      errors.push({ key: sourceId, message });
    }
  };

  if (includeCgi) {
    const { data, error } = await admin
      .from("rag_cgi")
      .select("source, article, content")
      .limit(limit);

    if (error) {
      errors.push({ key: "rag_cgi", message: error.message });
    } else {
      for (const row of (data ?? []) as RagCgiRow[]) {
        const key = docKey(row.source, row.article);
        await ingestRow(
          `${row.source} — ${row.article}`,
          row.content,
          "fiscal",
          key
        );
      }
    }
  }

  if (includeJuridique) {
    const { data, error } = await admin
      .from("rag_juridique")
      .select("source, article, categorie, content")
      .limit(limit);

    if (error) {
      errors.push({ key: "rag_juridique", message: error.message });
    } else {
      for (const row of (data ?? []) as RagJuridiqueRow[]) {
        const key = docKey(row.source, row.article, row.categorie);
        await ingestRow(
          `${row.source} — ${row.article}`,
          `${row.categorie}\n${row.content}`,
          "juridique",
          key
        );
      }
    }
  }

  return {
    imported: results.length,
    skipped,
    results,
    errors,
  };
}
