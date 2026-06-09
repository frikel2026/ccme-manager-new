/**
 * Façade unique fournisseur IA côté serveur (ADR-002).
 * Les routes API et l'agent Copilot passent par ce module — jamais d'appel direct depuis le client.
 */
import { completeChat } from "./complete";
import { getCopilotConfig } from "./copilot-config";
import { generateEmbedding } from "./embeddings";
import { runCopilotAgent } from "./agent";
import type {
  AgentRunOptions,
  AgentRunResult,
  ClassifyDocumentResult,
  GenerateAnswerOptions,
  CompleteChatResult,
} from "./types";

export type { GenerateAnswerOptions, AgentRunOptions, AgentRunResult };

/** Génère une réponse conversationnelle. */
export async function generateAnswer(
  options: GenerateAnswerOptions
): Promise<CompleteChatResult> {
  const config = getCopilotConfig();
  return completeChat({
    ...options,
    maxTokens: options.maxTokens ?? config.maxOutputTokens,
  });
}

export { generateEmbedding };

/** Résumé court d'un texte documentaire. */
export async function summarizeText(
  text: string,
  options?: { maxTokens?: number; provider?: GenerateAnswerOptions["provider"] }
): Promise<string> {
  const trimmed = text.trim().slice(0, 120_000);
  const result = await generateAnswer({
    provider: options?.provider,
    maxTokens: options?.maxTokens ?? 600,
    temperature: 0.2,
    messages: [
      {
        role: "system",
        content:
          "Tu résumes des documents comptables, fiscaux ou juridiques marocains pour des experts-comptables. Réponse concise en français, puces si utile.",
      },
      { role: "user", content: trimmed },
    ],
  });
  return result.text.trim();
}

/** Classification simple par étiquette (Phase 1 — sans fine-tuning). */
export async function classifyDocument(
  text: string,
  labels: string[]
): Promise<ClassifyDocumentResult> {
  const unique = [...new Set(labels.map((l) => l.trim()).filter(Boolean))];
  if (!unique.length) {
    return { label: "general", confidence: "low" };
  }

  const result = await generateAnswer({
    temperature: 0,
    maxTokens: 80,
    jsonMode: true,
    messages: [
      {
        role: "system",
        content: `Choisis UNE étiquette parmi : ${unique.join(", ")}. Réponds en JSON : {"label":"...","confidence":"high"|"medium"|"low"}`,
      },
      { role: "user", content: text.trim().slice(0, 8000) },
    ],
  });

  try {
    const parsed = JSON.parse(result.text) as { label?: string; confidence?: string };
    const label = unique.find(
      (l) => l.toLowerCase() === String(parsed.label ?? "").toLowerCase()
    );
    const confidence =
      parsed.confidence === "high" || parsed.confidence === "medium"
        ? parsed.confidence
        : "low";
    return { label: label ?? unique[0], confidence };
  } catch {
    return { label: unique[0], confidence: "low" };
  }
}

/**
 * Agent Copilot — RAG + outils lecture seule (Phase 2) + prompt système.
 */
export async function runAgent(options: AgentRunOptions): Promise<AgentRunResult> {
  return runCopilotAgent(options);
}
