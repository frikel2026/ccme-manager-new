import { describe, expect, it } from "@jest/globals";
import {
  getCopilotConfig,
  isCopilotEnabled,
  isCopilotToolsEnabled,
  getMaxToolCallsPerTurn,
  validateCopilotReady,
} from "./copilot-config";

describe("copilot config", () => {
  it("defaults tools disabled (phase 1 pure)", () => {
    const prev = process.env.AI_TOOLS_ENABLED;
    delete process.env.AI_TOOLS_ENABLED;
    expect(isCopilotToolsEnabled()).toBe(false);
    process.env.AI_TOOLS_ENABLED = "true";
    expect(isCopilotToolsEnabled()).toBe(true);
    if (prev) process.env.AI_TOOLS_ENABLED = prev;
    else delete process.env.AI_TOOLS_ENABLED;
  });

  it("caps tool calls per turn", () => {
    const prev = process.env.AI_MAX_TOOL_CALLS;
    process.env.AI_MAX_TOOL_CALLS = "12";
    expect(getMaxToolCallsPerTurn()).toBe(6);
    delete process.env.AI_MAX_TOOL_CALLS;
    expect(getMaxToolCallsPerTurn()).toBe(4);
    if (prev) process.env.AI_MAX_TOOL_CALLS = prev;
  });

  it("defaults agent enabled", () => {
    const prev = process.env.AI_AGENT_ENABLED;
    delete process.env.AI_AGENT_ENABLED;
    expect(isCopilotEnabled()).toBe(true);
    if (prev) process.env.AI_AGENT_ENABLED = prev;
  });

  it("parses numeric limits", () => {
    const prev = {
      in: process.env.AI_MAX_INPUT_TOKENS,
      out: process.env.AI_MAX_OUTPUT_TOKENS,
      sim: process.env.AI_MIN_SIMILARITY,
    };
    process.env.AI_MAX_INPUT_TOKENS = "4000";
    process.env.AI_MAX_OUTPUT_TOKENS = "1500";
    process.env.AI_MIN_SIMILARITY = "0.8";
    const cfg = getCopilotConfig();
    expect(cfg.maxInputTokens).toBe(4000);
    expect(cfg.maxOutputTokens).toBe(1500);
    expect(cfg.minSimilarity).toBe(0.8);
    if (prev.in) process.env.AI_MAX_INPUT_TOKENS = prev.in;
    else delete process.env.AI_MAX_INPUT_TOKENS;
    if (prev.out) process.env.AI_MAX_OUTPUT_TOKENS = prev.out;
    else delete process.env.AI_MAX_OUTPUT_TOKENS;
    if (prev.sim) process.env.AI_MIN_SIMILARITY = prev.sim;
    else delete process.env.AI_MIN_SIMILARITY;
  });

  it("reports disabled when AI_AGENT_ENABLED=false", () => {
    const prev = process.env.AI_AGENT_ENABLED;
    process.env.AI_AGENT_ENABLED = "false";
    const result = validateCopilotReady();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toContain("désactivé");
    if (prev) process.env.AI_AGENT_ENABLED = prev;
    else delete process.env.AI_AGENT_ENABLED;
  });

  it("requires OpenAI key for embeddings when enabled", () => {
    const prev = {
      enabled: process.env.AI_AGENT_ENABLED,
      openai: process.env.OPENAI_API_KEY,
      anthropic: process.env.ANTHROPIC_API_KEY,
    };
    process.env.AI_AGENT_ENABLED = "true";
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    const result = validateCopilotReady();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toMatch(/fournisseur|OPENAI_API_KEY/i);
    }
    if (prev.enabled) process.env.AI_AGENT_ENABLED = prev.enabled;
    else delete process.env.AI_AGENT_ENABLED;
    if (prev.openai) process.env.OPENAI_API_KEY = prev.openai;
    if (prev.anthropic) process.env.ANTHROPIC_API_KEY = prev.anthropic;
  });
});
