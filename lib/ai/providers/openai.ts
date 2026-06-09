import type { CompleteChatOptions, CompleteChatResult } from "../types";
import type { ProviderRuntimeConfig } from "./config";
import { completeOpenAiCompatible } from "./openai-chat";

export async function completeWithOpenAi(
  config: ProviderRuntimeConfig,
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new Error("OPENAI_API_KEY manquant.");

  return completeOpenAiCompatible(
    {
      apiKey,
      baseURL: process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1",
      model: config.model,
      maxTokens: config.maxTokens,
      providerId: "openai",
      errorLabel: "OpenAI",
    },
    options
  );
}
