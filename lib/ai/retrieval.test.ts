import { describe, expect, it } from "@jest/globals";
import { mapRpcRowToRetrievalChunk } from "./retrieval";

describe("retrieval", () => {
  it("maps RPC rows to RetrievalChunk", () => {
    const chunk = mapRpcRowToRetrievalChunk({
      document_id: "doc-1",
      chunk_id: "chunk-1",
      title: "Note TVA",
      content: "Taux 20 %",
      source_url: "https://example.com",
      version: "2024",
      section_title: "Prestations",
      page_number: 2,
      domain: "fiscal",
      similarity: 0.88,
    });

    expect(chunk.documentId).toBe("doc-1");
    expect(chunk.chunkId).toBe("chunk-1");
    expect(chunk.domain).toBe("fiscal");
    expect(chunk.similarity).toBe(0.88);
    expect(chunk.pageNumber).toBe(2);
  });

  it("coerces invalid similarity to zero", () => {
    const chunk = mapRpcRowToRetrievalChunk({
      document_id: "doc-1",
      chunk_id: "chunk-1",
      title: "Note",
      content: "Texte",
      source_url: null,
      version: null,
      section_title: null,
      page_number: null,
      domain: "general",
      similarity: "not-a-number" as unknown as number,
    });
    expect(chunk.similarity).toBe(0);
  });
});
