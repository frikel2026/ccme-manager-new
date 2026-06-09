import type { AiProviderId } from "./types";
import { getDefaultAiProvider, isAnyAiProviderConfigured } from "./providers/config";

const DEFAULT_ORG_ID = "00000000-0000-4000-8000-000000000001";

export type CopilotConfig = {
  enabled: boolean;
  organizationId: string;
  maxInputTokens: number;
  maxOutputTokens: number;
  maxRetrievalResults: number;
  minSimilarity: number;
  requestsPerMinute: number;
  embeddingModel: string;
  provider: AiProviderId | null;
};

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function parseSimilarity(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(0.99, Math.max(0, n));
}

function parseEnabled(raw: string | undefined): boolean {
  const v = (raw ?? "true").trim().toLowerCase();
  return v !== "false" && v !== "0" && v !== "off" && v !== "no";
}

/** CCME Copilot activé (AI_AGENT_ENABLED, défaut true). */
export function isCopilotEnabled(): boolean {
  return parseEnabled(process.env.AI_AGENT_ENABLED);
}

/** Outils lecture seule Phase 2 (AI_TOOLS_ENABLED, défaut false — Phase 1 pure). */
export function isCopilotToolsEnabled(): boolean {
  return parseEnabled(process.env.AI_TOOLS_ENABLED ?? "false");
}

/** Nombre max d'appels d'outils par tour de chat. */
export function getMaxToolCallsPerTurn(): number {
  return Math.min(6, parsePositiveInt(process.env.AI_MAX_TOOL_CALLS, 4));
}

export function getCopilotOrganizationId(): string {
  return process.env.CCME_ORGANIZATION_ID?.trim() || DEFAULT_ORG_ID;
}

export function getCopilotConfig(): CopilotConfig {
  return {
    enabled: isCopilotEnabled(),
    organizationId: getCopilotOrganizationId(),
    maxInputTokens: parsePositiveInt(process.env.AI_MAX_INPUT_TOKENS, 8000),
    maxOutputTokens: parsePositiveInt(
      process.env.AI_MAX_OUTPUT_TOKENS ?? process.env.AI_MAX_TOKENS,
      2000
    ),
    maxRetrievalResults: parsePositiveInt(process.env.AI_MAX_RETRIEVAL_RESULTS, 8),
    minSimilarity: parseSimilarity(process.env.AI_MIN_SIMILARITY, 0.72),
    requestsPerMinute: parsePositiveInt(process.env.AI_REQUESTS_PER_MINUTE, 20),
    embeddingModel:
      process.env.OPENAI_EMBEDDING_MODEL?.trim() || "text-embedding-3-small",
    provider: getDefaultAiProvider(),
  };
}

export type CopilotReadyResult =
  | { ok: true; config: CopilotConfig }
  | { ok: false; reason: string };

/** Vérifie que le Copilot peut répondre (activé + fournisseur IA configuré). */
export function validateCopilotReady(): CopilotReadyResult {
  const config = getCopilotConfig();
  if (!config.enabled) {
    return { ok: false, reason: "CCME Copilot désactivé (AI_AGENT_ENABLED=false)." };
  }
  if (!isAnyAiProviderConfigured()) {
    return {
      ok: false,
      reason:
        "Aucun fournisseur IA configuré. Définissez OPENAI_API_KEY ou AI_PROVIDER dans .env.local.",
    };
  }
  if (!process.env.OPENAI_API_KEY?.trim()) {
    return {
      ok: false,
      reason:
        "OPENAI_API_KEY requis pour les embeddings RAG du Copilot (text-embedding-3-small).",
    };
  }
  return { ok: true, config };
}
