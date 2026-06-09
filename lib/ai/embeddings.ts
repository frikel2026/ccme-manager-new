/**
 * Façade embeddings CCME Copilot — délègue à lib/rag/embed.ts (1536 dims).
 */
export {
  createEmbedding,
  EMBEDDING_DIM,
  EMBEDDING_MODEL,
} from "@/lib/rag/embed";

import { createEmbedding } from "@/lib/rag/embed";

/** Alias ADR provider.ts — génère un vecteur pour la recherche sémantique. */
export async function generateEmbedding(text: string): Promise<number[]> {
  return createEmbedding(text);
}
