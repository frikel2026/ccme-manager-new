import type { CompleteChatOptions, CompleteChatResult } from "../types";
import type { ProviderRuntimeConfig } from "./config";

/**
 * Microsoft Copilot 365 (entreprise) s’appuie sur Azure OpenAI Service.
 * Configurez AZURE_OPENAI_* dans .env.local (portail Azure → OpenAI).
 */
type AzureChatResponse = {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: { message?: string };
};

export async function completeWithCopilot365(
  config: ProviderRuntimeConfig,
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const apiKey = process.env.AZURE_OPENAI_API_KEY?.trim();
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim()?.replace(/\/$/, "");
  const deployment =
    process.env.AZURE_OPENAI_DEPLOYMENT?.trim() ||
    process.env.AZURE_OPENAI_DEPLOYMENT_NAME?.trim();

  if (!apiKey || !endpoint || !deployment) {
    throw new Error(
      "Copilot 365 / Azure : AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT et AZURE_OPENAI_DEPLOYMENT requis."
    );
  }

  const apiVersion =
    process.env.AZURE_OPENAI_API_VERSION?.trim() || "2024-08-01-preview";

  const url = `${endpoint}/openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=${encodeURIComponent(apiVersion)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages: options.messages,
      temperature: options.temperature ?? 0.35,
      max_tokens: options.maxTokens ?? Math.min(config.maxTokens, 8192),
      ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  const data = (await res.json()) as AzureChatResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `Azure OpenAI HTTP ${res.status}`);
  }

  const text = data.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("Réponse Copilot 365 / Azure vide.");

  return {
    text,
    model: deployment,
    provider: "copilot365",
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens ?? 0,
          completionTokens: data.usage.completion_tokens ?? 0,
          totalTokens: data.usage.total_tokens ?? 0,
        }
      : undefined,
  };
}
