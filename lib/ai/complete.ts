import type { AiProviderId, CompleteChatOptions, CompleteChatResult } from "./types";
import {
  getDefaultAiProvider,
  getProviderConfig,
  isAnyAiProviderConfigured,
  parseAiProviderId,
} from "./providers/config";
import { completeWithOpenAi } from "./providers/openai";
import { completeWithChatGpt } from "./providers/chatgpt";
import { completeWithClaude } from "./providers/anthropic";
import { completeWithCopilot365 } from "./providers/copilot365";

export type { ChatMessage, CompleteChatOptions, CompleteChatResult } from "./types";
export {
  isAnyAiProviderConfigured,
  isProviderConfigured,
  getDefaultAiProvider,
  listAiProviderStatuses,
  parseAiProviderId,
} from "./providers/config";

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      "Aucun fournisseur IA configuré. Voir docs/AI_PROVIDERS.md (ChatGPT, OpenAI, Claude, Copilot 365)."
    );
    this.name = "AiNotConfiguredError";
  }
}

function resolveProvider(requested?: AiProviderId | string | null): AiProviderId {
  const explicit = typeof requested === "string" ? parseAiProviderId(requested) : requested;
  if (explicit) {
    const cfg = getProviderConfig(explicit);
    if (!cfg) {
      throw new Error(`Fournisseur IA « ${explicit} » non configuré (.env.local).`);
    }
    return explicit;
  }
  const def = getDefaultAiProvider();
  if (!def) throw new AiNotConfiguredError();
  return def;
}

export async function completeChat(
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const providerId = resolveProvider(options.provider ?? null);
  const config = getProviderConfig(providerId);
  if (!config) throw new AiNotConfiguredError();

  switch (providerId) {
    case "openai":
      return completeWithOpenAi(config, options);
    case "chatgpt":
      return completeWithChatGpt(config, options);
    case "claude":
      return completeWithClaude(config, options);
    case "copilot365":
      return completeWithCopilot365(config, options);
    default:
      throw new AiNotConfiguredError();
  }
}
