import type { AiProviderId, AiProviderStatus } from "../types";
import { getChatGptApiKey } from "./chatgpt";

export type ProviderRuntimeConfig = {
  id: AiProviderId;
  model: string;
  maxTokens: number;
};

const PROVIDER_LABELS: Record<AiProviderId, string> = {
  openai: "OpenAI API",
  chatgpt: "ChatGPT (OpenAI)",
  claude: "Claude (Anthropic)",
  copilot365: "Microsoft Copilot 365 (Azure OpenAI)",
};

/** OpenAI en priorité pour couverture globale ; ChatGPT si clé dédiée seule. */
const PROVIDER_ORDER: AiProviderId[] = ["openai", "chatgpt", "claude", "copilot365"];

export function parseAiProviderId(raw: string | undefined | null): AiProviderId | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (v === "openai" || v === "gpt") return "openai";
  if (v === "chatgpt" || v === "chat-gpt" || v === "chat_gpt") return "chatgpt";
  if (v === "claude" || v === "anthropic") return "claude";
  if (v === "copilot365" || v === "copilot" || v === "azure" || v === "m365") {
    return "copilot365";
  }
  return null;
}

export function getDefaultAiProvider(): AiProviderId | null {
  const fromEnv = parseAiProviderId(process.env.AI_PROVIDER);
  if (fromEnv && isProviderConfigured(fromEnv)) return fromEnv;
  for (const id of PROVIDER_ORDER) {
    if (isProviderConfigured(id)) return id;
  }
  return null;
}

export function isAnyAiProviderConfigured(): boolean {
  return getDefaultAiProvider() !== null;
}

export function isProviderConfigured(id: AiProviderId): boolean {
  switch (id) {
    case "openai":
      return Boolean(process.env.OPENAI_API_KEY?.trim());
    case "chatgpt":
      return Boolean(getChatGptApiKey());
    case "claude":
      return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
    case "copilot365":
      return Boolean(
        process.env.AZURE_OPENAI_API_KEY?.trim() &&
          process.env.AZURE_OPENAI_ENDPOINT?.trim() &&
          (process.env.AZURE_OPENAI_DEPLOYMENT?.trim() ||
            process.env.AZURE_OPENAI_DEPLOYMENT_NAME?.trim())
      );
    default:
      return false;
  }
}

export function getProviderConfig(id: AiProviderId): ProviderRuntimeConfig | null {
  if (!isProviderConfigured(id)) return null;

  const maxTokensRaw = Number(process.env.AI_MAX_TOKENS ?? process.env.OPENAI_MAX_TOKENS ?? "4096");
  const maxTokens = Number.isFinite(maxTokensRaw) && maxTokensRaw > 0 ? maxTokensRaw : 4096;

  switch (id) {
    case "openai":
      return {
        id,
        model: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
        maxTokens,
      };
    case "chatgpt":
      return {
        id,
        model:
          process.env.CHATGPT_MODEL?.trim() ||
          process.env.OPENAI_MODEL?.trim() ||
          "gpt-4o",
        maxTokens,
      };
    case "claude":
      return {
        id,
        model: process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-20250514",
        maxTokens,
      };
    case "copilot365":
      return {
        id,
        model:
          process.env.AZURE_OPENAI_DEPLOYMENT?.trim() ||
          process.env.AZURE_OPENAI_DEPLOYMENT_NAME?.trim() ||
          "gpt-4o",
        maxTokens,
      };
    default:
      return null;
  }
}

export function listAiProviderStatuses(): AiProviderStatus[] {
  return PROVIDER_ORDER.map((id) => {
    const cfg = getProviderConfig(id);
    return {
      id,
      label: PROVIDER_LABELS[id],
      configured: isProviderConfigured(id),
      model: cfg?.model ?? null,
      endpointHint:
        id === "openai"
          ? process.env.OPENAI_BASE_URL?.trim() || "https://api.openai.com/v1"
          : id === "chatgpt"
            ? process.env.CHATGPT_BASE_URL?.trim() ||
              process.env.OPENAI_BASE_URL?.trim() ||
              "https://api.openai.com/v1"
            : id === "claude"
              ? "https://api.anthropic.com"
              : process.env.AZURE_OPENAI_ENDPOINT?.trim() || null,
    };
  });
}
