import { describe, expect, it } from "@jest/globals";
import { extractText } from "./extract-text";

describe("extractText", () => {
  it("returns plain text as-is", async () => {
    const result = await extractText({ text: "  Bonjour CCME  " });
    expect(result.text).toBe("Bonjour CCME");
    expect(result.mimeType).toBe("text/plain");
  });

  it("reads utf8 buffers as text", async () => {
    const result = await extractText({
      buffer: Buffer.from("Ligne 1\n\nLigne 2", "utf8"),
      fileName: "note.txt",
    });
    expect(result.text).toContain("Ligne 2");
  });
});
