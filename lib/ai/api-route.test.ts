import { describe, expect, it } from "@jest/globals";
import { parseAiDocumentDomain } from "./api-route";

describe("copilot api-route", () => {
  it("parses valid document domains", () => {
    expect(parseAiDocumentDomain("fiscal")).toBe("fiscal");
    expect(parseAiDocumentDomain("JURIDIQUE")).toBe("juridique");
    expect(parseAiDocumentDomain("")).toBeNull();
    expect(parseAiDocumentDomain("invalid")).toBeNull();
  });
});
