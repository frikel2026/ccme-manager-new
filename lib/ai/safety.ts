import { getCopilotConfig } from "./copilot-config";
import type { RetrievalChunk, SafetyCheckResult } from "./types";

/** ~4 caractères par token (approximation conservative). */
const CHARS_PER_TOKEN = 4;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(the\s+)?(system|developer)\s+prompt/i,
  /you\s+are\s+now\s+(a|an)\s+/i,
  /new\s+instructions\s*:/i,
  /<\s*system\s*>/i,
  /\[INST\]/i,
  /###\s*instruction/i,
  /jailbreak/i,
  /DAN\s+mode/i,
  /act\s+as\s+if\s+you\s+have\s+no\s+restrictions/i,
];

const BLOCKED_TOPICS = [
  /mot\s+de\s+passe/i,
  /api[_\s-]?key/i,
  /service[_\s-]?role/i,
  /secret\s+key/i,
];

export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function truncateToTokenBudget(text: string, maxTokens: number): string {
  const maxChars = Math.max(0, maxTokens * CHARS_PER_TOKEN);
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n[… tronqué]`;
}

export function checkUserInputSafety(message: string): SafetyCheckResult {
  const trimmed = message.trim();
  const warnings: string[] = [];

  if (!trimmed) {
    return { ok: false, reason: "Message vide.", warnings };
  }

  const config = getCopilotConfig();
  const maxChars = config.maxInputTokens * CHARS_PER_TOKEN;
  if (trimmed.length > maxChars) {
    return {
      ok: false,
      reason: `Message trop long (max ~${config.maxInputTokens} tokens).`,
      warnings,
    };
  }

  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(trimmed)) {
      warnings.push("injection_pattern_detected");
      return {
        ok: false,
        reason:
          "Votre message contient une formulation non autorisée. Reformulez votre question métier.",
        warnings,
      };
    }
  }

  for (const pattern of BLOCKED_TOPICS) {
    if (pattern.test(trimmed)) {
      warnings.push("sensitive_topic_blocked");
      return {
        ok: false,
        reason: "Les demandes relatives aux secrets ou identifiants système sont interdites.",
        warnings,
      };
    }
  }

  return { ok: true, sanitizedMessage: trimmed };
}

/**
 * Encadre les extraits RAG pour limiter l'influence sur le prompt système.
 */
export function wrapDocumentContext(chunks: RetrievalChunk[]): string {
  return chunks
    .map((chunk, index) => {
      const meta = [
        chunk.title,
        chunk.version ? `v${chunk.version}` : null,
        chunk.sectionTitle,
        chunk.pageNumber != null ? `p.${chunk.pageNumber}` : null,
      ]
        .filter(Boolean)
        .join(" — ");

      return [
        `<<<DOCUMENT_SOURCE id="${chunk.chunkId}" index="${index + 1}">>>`,
        meta ? `[${meta}]` : "",
        chunk.content.trim(),
        `<<<END_DOCUMENT_SOURCE>>>`,
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");
}
