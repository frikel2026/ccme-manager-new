/** Rétrocompatibilité OpenAI — préférez lib/ai/complete.ts et providers/config.ts */

import {
  getDefaultAiProvider,
  getProviderConfig,
  isAnyAiProviderConfigured,
  isProviderConfigured,
} from "./providers/config";

export type OpenAiConfig = {
  apiKey: string;
  model: string;
  baseURL?: string;
  maxTokens: number;
};

export function isOpenAiConfigured(): boolean {
  return isProviderConfigured("openai");
}

export function getOpenAiConfig(): OpenAiConfig | null {
  if (!isOpenAiConfigured()) return null;
  const cfg = getProviderConfig("openai");
  if (!cfg) return null;
  return {
    apiKey: process.env.OPENAI_API_KEY!.trim(),
    model: cfg.model,
    baseURL: process.env.OPENAI_BASE_URL?.trim(),
    maxTokens: cfg.maxTokens,
  };
}

export { isAnyAiProviderConfigured, getDefaultAiProvider };
