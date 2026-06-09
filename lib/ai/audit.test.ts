import { describe, expect, it } from "@jest/globals";
import {
  deriveConversationTitle,
  mapConversationRow,
  mapMessageRow,
  messagesToChatHistory,
} from "./audit";

describe("copilot audit helpers", () => {
  it("derives a short conversation title", () => {
    expect(deriveConversationTitle("  Quelle TVA sur les prestations ?  ")).toBe(
      "Quelle TVA sur les prestations ?"
    );
    const long = "A".repeat(120);
    const titled = deriveConversationTitle(long);
    expect(titled.length).toBeLessThanOrEqual(80);
    expect(titled.endsWith("…")).toBe(true);
  });

  it("maps conversation and message rows", () => {
    const conv = mapConversationRow({
      id: "c1",
      organization_id: "org",
      user_id: "u1",
      client_id: 42,
      title: "Test",
      status: "active",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-02T00:00:00Z",
    });
    expect(conv.clientId).toBe(42);
    expect(conv.status).toBe("active");

    const msg = mapMessageRow({
      id: "m1",
      conversation_id: "c1",
      role: "assistant",
      content: "Réponse",
      model: "gpt-4o-mini",
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(msg.role).toBe("assistant");
  });

  it("converts stored messages to chat history", () => {
    const history = messagesToChatHistory([
      {
        id: "1",
        conversationId: "c1",
        role: "user",
        content: "Bonjour",
        model: null,
        createdAt: "",
      },
      {
        id: "2",
        conversationId: "c1",
        role: "assistant",
        content: "Bonjour !",
        model: "gpt-4o-mini",
        createdAt: "",
      },
      {
        id: "3",
        conversationId: "c1",
        role: "system",
        content: "ignored",
        model: null,
        createdAt: "",
      },
    ]);
    expect(history).toEqual([
      { role: "user", content: "Bonjour" },
      { role: "assistant", content: "Bonjour !" },
    ]);
  });
});
