import { describe, expect, it } from "@jest/globals";
import {
  buildCopilotMessages,
  buildInsufficientSourcesMessage,
  COPILOT_SYSTEM_PROMPT,
} from "./prompts";

describe("copilot prompts", () => {
  it("includes system rules and user question", () => {
    const messages = buildCopilotMessages({
      userMessage: "Quel taux de TVA ?",
      contextBlock: "<<<DOCUMENT_SOURCE>>>Taux 20 %<<<END_DOCUMENT_SOURCE>>>",
      domain: "fiscal",
    });

    expect(messages[0].role).toBe("system");
    expect(messages[0].content).toContain(COPILOT_SYSTEM_PROMPT.slice(0, 40));
    expect(messages[0].content).toContain("Domaine filtré : fiscal");
    const last = messages[messages.length - 1];
    expect(last.role).toBe("user");
    expect(last.content).toContain("Quel taux de TVA ?");
    expect(last.content).toContain("Extraits documentaires");
  });

  it("keeps only recent user/assistant history", () => {
    const messages = buildCopilotMessages({
      userMessage: "Suite ?",
      contextBlock: "contexte",
      history: [
        { role: "system", content: "ignored" },
        { role: "user", content: "u1" },
        { role: "assistant", content: "a1" },
        { role: "user", content: "u2" },
        { role: "assistant", content: "a2" },
        { role: "user", content: "u3" },
        { role: "assistant", content: "a3" },
        { role: "user", content: "u4" },
        { role: "assistant", content: "a4" },
      ],
    });

    const historyRoles = messages
      .slice(1, -1)
      .map((m) => m.content)
      .join("|");
    expect(historyRoles).not.toContain("u1");
    expect(historyRoles).toContain("u4");
    expect(historyRoles).toContain("a4");
  });

  it("returns a helpful insufficient-sources message", () => {
    const msg = buildInsufficientSourcesMessage();
    expect(msg).toContain("document interne");
    expect(msg).toContain("Reformulez");
  });

  it("includes application data block when tools ran", () => {
    const messages = buildCopilotMessages({
      userMessage: "Quelles obligations pour ce client ?",
      contextBlock: "",
      toolResultsBlock: '<<<APP_DATA tool="list_client_obligations">>>\n{"obligations":[]}\n<<<END_APP_DATA>>>',
    });
    const last = messages[messages.length - 1];
    expect(last.content).toContain("Données applicatives");
    expect(last.content).toContain("APP_DATA");
  });
});
