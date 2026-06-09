import type { CompleteChatOptions, CompleteChatResult } from "./types";
import { completeWithOpenAi } from "./providers/openai";
import { getProviderConfig } from "./providers/config";
import { generateEmbedding } from "./embeddings";

export type OpenAiProviderOptions = CompleteChatOptions;

/** Complétion chat via le fournisseur OpenAI natif. */
export async function openAiComplete(
  options: OpenAiProviderOptions
): Promise<CompleteChatResult> {
  const config = getProviderConfig("openai");
  if (!config) {
    throw new Error("OpenAI non configuré (OPENAI_API_KEY manquant).");
  }
  return completeWithOpenAi(config, options);
}

/** Embeddings OpenAI — utilisé par le pipeline RAG Copilot. */
export async function openAiEmbedding(text: string): Promise<number[]> {
  return generateEmbedding(text);
}
