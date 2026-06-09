import type { CompleteChatOptions, CompleteChatResult } from "../types";
import type { ProviderRuntimeConfig } from "./config";

type AnthropicResponse = {
  model?: string;
  content?: Array<{ type: string; text?: string }>;
  usage?: { input_tokens?: number; output_tokens?: number };
  error?: { message?: string };
};

export async function completeWithClaude(
  config: ProviderRuntimeConfig,
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY manquant.");

  const systemParts = options.messages.filter((m) => m.role === "system").map((m) => m.content);
  const system = systemParts.join("\n\n") || undefined;
  const messages = options.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    }));

  if (!messages.length) {
    throw new Error("Aucun message utilisateur pour Claude.");
  }

  const apiVersion = process.env.ANTHROPIC_API_VERSION?.trim() || "2023-06-01";
  const base = (process.env.ANTHROPIC_BASE_URL?.trim() || "https://api.anthropic.com").replace(
    /\/$/,
    ""
  );

  const res = await fetch(`${base}/v1/messages`, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": apiVersion,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: options.maxTokens ?? Math.min(config.maxTokens, 8192),
      temperature: options.temperature ?? 0.35,
      system,
      messages,
    }),
  });

  const data = (await res.json()) as AnthropicResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `Claude HTTP ${res.status}`);
  }

  const text =
    data.content
      ?.filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("")
      .trim() ?? "";
  if (!text) throw new Error("Réponse Claude vide.");

  const input = data.usage?.input_tokens ?? 0;
  const output = data.usage?.output_tokens ?? 0;

  return {
    text,
    model: data.model ?? config.model,
    provider: "claude",
    usage: {
      promptTokens: input,
      completionTokens: output,
      totalTokens: input + output,
    },
  };
}
