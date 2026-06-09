import { describe, expect, it } from "@jest/globals";
import { chunkText } from "./chunk-text";

describe("chunkText", () => {
  it("returns empty for blank input", () => {
    expect(chunkText("   ")).toEqual([]);
  });

  it("keeps short text as one chunk", () => {
    const chunks = chunkText("Article 1.\n\nArticle 2.");
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks[0].chunkIndex).toBe(0);
    expect(chunks[0].content).toContain("Article 1");
  });

  it("splits very long paragraphs", () => {
    const long = `${"Phrase longue. ".repeat(200)}`.trim();
    const chunks = chunkText(long, { maxChunkChars: 400, overlapChars: 40 });
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(500);
      expect(chunk.tokenCount).toBeGreaterThan(0);
    }
  });
});
