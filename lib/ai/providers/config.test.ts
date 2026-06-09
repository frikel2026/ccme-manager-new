import { describe, expect, it } from "@jest/globals";
import {
  getDefaultAiProvider,
  isProviderConfigured,
  parseAiProviderId,
} from "./config";

describe("ai providers config", () => {
  it("parses provider aliases", () => {
    expect(parseAiProviderId("chatgpt")).toBe("chatgpt");
    expect(parseAiProviderId("chat-gpt")).toBe("chatgpt");
    expect(parseAiProviderId("claude")).toBe("claude");
    expect(parseAiProviderId("anthropic")).toBe("claude");
    expect(parseAiProviderId("copilot")).toBe("copilot365");
    expect(parseAiProviderId("azure")).toBe("copilot365");
    expect(parseAiProviderId("m365")).toBe("copilot365");
  });

  it("reports unconfigured without env keys", () => {
    const prev = {
      o: process.env.OPENAI_API_KEY,
      a: process.env.ANTHROPIC_API_KEY,
      z: process.env.AZURE_OPENAI_API_KEY,
    };
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AZURE_OPENAI_API_KEY;
    expect(isProviderConfigured("openai")).toBe(false);
    expect(isProviderConfigured("claude")).toBe(false);
    expect(getDefaultAiProvider()).toBeNull();
    if (prev.o) process.env.OPENAI_API_KEY = prev.o;
    if (prev.a) process.env.ANTHROPIC_API_KEY = prev.a;
    if (prev.z) process.env.AZURE_OPENAI_API_KEY = prev.z;
  });
});
