import type { CompleteChatOptions, CompleteChatResult } from "../types";
import type { ProviderRuntimeConfig } from "./config";
import { completeOpenAiCompatible } from "./openai-chat";

/** ChatGPT = API OpenAI (platform.openai.com). Clé dédiée ou partagée avec OPENAI_API_KEY. */
export function getChatGptApiKey(): string | null {
  return process.env.CHATGPT_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim() || null;
}

export async function completeWithChatGpt(
  config: ProviderRuntimeConfig,
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const apiKey = getChatGptApiKey();
  if (!apiKey) {
    throw new Error("CHATGPT_API_KEY ou OPENAI_API_KEY manquant.");
  }

  const base =
    process.env.CHATGPT_BASE_URL?.trim() ||
    process.env.OPENAI_BASE_URL?.trim() ||
    "https://api.openai.com/v1";

  return completeOpenAiCompatible(
    {
      apiKey,
      baseURL: base,
      model: config.model,
      maxTokens: config.maxTokens,
      providerId: "chatgpt",
      errorLabel: "ChatGPT",
    },
    options
  );
}
