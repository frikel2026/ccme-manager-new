import type { CopilotCitation, RetrievalChunk } from "./types";

export function formatCitationLabel(chunk: Pick<
  RetrievalChunk,
  "title" | "version" | "sectionTitle" | "pageNumber"
>): string {
  const parts = [chunk.title];
  if (chunk.version) parts.push(`v${chunk.version}`);
  if (chunk.sectionTitle) parts.push(chunk.sectionTitle);
  if (chunk.pageNumber != null) parts.push(`p. ${chunk.pageNumber}`);
  return parts.join(" — ");
}

export function retrievalChunkToCitation(chunk: RetrievalChunk): CopilotCitation {
  return {
    documentId: chunk.documentId,
    chunkId: chunk.chunkId,
    title: chunk.title,
    version: chunk.version,
    section: chunk.sectionTitle,
    page: chunk.pageNumber,
    similarity: chunk.similarity,
    citationLabel: formatCitationLabel(chunk),
  };
}

export function retrievalChunksToCitations(chunks: RetrievalChunk[]): CopilotCitation[] {
  return mergeDuplicateCitations(chunks.map(retrievalChunkToCitation));
}

/** Regroupe par document, conserve la meilleure similarité. */
export function mergeDuplicateCitations(citations: CopilotCitation[]): CopilotCitation[] {
  const byDoc = new Map<string, CopilotCitation>();
  for (const cite of citations) {
    const existing = byDoc.get(cite.documentId);
    if (!existing || cite.similarity > existing.similarity) {
      byDoc.set(cite.documentId, cite);
    }
  }
  return [...byDoc.values()].sort((a, b) => b.similarity - a.similarity);
}
