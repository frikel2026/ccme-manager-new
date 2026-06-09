import { describe, expect, it } from "@jest/globals";
import {
  buildToolCatalogForPrompt,
  isCopilotToolName,
  validateToolCall,
} from "./registry";
import { formatToolResultsForPrompt, summarizeToolWarnings } from "./format-results";
import type { ExecutedToolResult } from "./types";

describe("copilot tool registry", () => {
  it("lists known tool names", () => {
    expect(isCopilotToolName("search_clients")).toBe(true);
    expect(isCopilotToolName("delete_client")).toBe(false);
    expect(buildToolCatalogForPrompt()).toContain("search_clients");
  });

  it("validates required parameters", () => {
    expect(
      validateToolCall({ name: "search_clients", arguments: { query: "Atlas" } })
    ).toBeNull();
    expect(
      validateToolCall({ name: "search_clients", arguments: {} })
    ).toContain("query");
    expect(
      validateToolCall({ name: "get_client", arguments: { clientId: "42" } })
    ).toBeNull();
  });

  it("formats tool results for prompt", () => {
    const results: ExecutedToolResult[] = [
      {
        name: "search_clients",
        arguments: { query: "Atlas" },
        result: {
          ok: true,
          summary: "1 client trouvé",
          data: { clients: [{ id: 1, label: "Atlas SARL" }] },
        },
      },
    ];
    const block = formatToolResultsForPrompt(results);
    expect(block).toContain("<<<APP_DATA");
    expect(block).toContain("Atlas SARL");
    expect(summarizeToolWarnings(results)).toContain("tools_used:search_clients");
  });
});
