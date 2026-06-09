import { describe, expect, it } from "@jest/globals";
import {
  formatCitationLabel,
  mergeDuplicateCitations,
  retrievalChunksToCitations,
} from "./citations";
import type { RetrievalChunk } from "./types";

function makeChunk(overrides: Partial<RetrievalChunk> = {}): RetrievalChunk {
  return {
    documentId: "doc-1",
    chunkId: "chunk-1",
    title: "Note TVA",
    content: "Taux 20 %",
    sourceUrl: null,
    version: "2024",
    sectionTitle: "Prestations",
    pageNumber: 3,
    domain: "fiscal",
    similarity: 0.85,
    ...overrides,
  };
}

describe("copilot citations", () => {
  it("formats citation labels with metadata", () => {
    expect(formatCitationLabel(makeChunk())).toBe(
      "Note TVA — v2024 — Prestations — p. 3"
    );
    expect(formatCitationLabel(makeChunk({ version: null, pageNumber: null }))).toBe(
      "Note TVA — Prestations"
    );
  });

  it("merges duplicate documents keeping best similarity", () => {
    const merged = mergeDuplicateCitations([
      {
        documentId: "doc-a",
        chunkId: "c1",
        title: "A",
        version: null,
        section: null,
        page: null,
        similarity: 0.7,
        citationLabel: "A",
      },
      {
        documentId: "doc-a",
        chunkId: "c2",
        title: "A",
        version: null,
        section: null,
        page: null,
        similarity: 0.9,
        citationLabel: "A",
      },
      {
        documentId: "doc-b",
        chunkId: "c3",
        title: "B",
        version: null,
        section: null,
        page: null,
        similarity: 0.8,
        citationLabel: "B",
      },
    ]);

    expect(merged).toHaveLength(2);
    expect(merged[0].documentId).toBe("doc-a");
    expect(merged[0].similarity).toBe(0.9);
    expect(merged[1].documentId).toBe("doc-b");
  });

  it("maps retrieval chunks to sorted citations", () => {
    const cites = retrievalChunksToCitations([
      makeChunk({ documentId: "doc-1", similarity: 0.6 }),
      makeChunk({ documentId: "doc-2", chunkId: "chunk-2", title: "CGI", similarity: 0.95 }),
    ]);
    expect(cites[0].documentId).toBe("doc-2");
    expect(cites[0].citationLabel).toContain("CGI");
  });
});
