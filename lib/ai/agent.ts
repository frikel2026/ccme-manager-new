import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ensureConversation,
  loadConversationMessages,
  messagesToChatHistory,
  persistAssistantMessage,
  persistUserMessage,
} from "./audit";
import {
  getCopilotConfig,
  isCopilotToolsEnabled,
  validateCopilotReady,
} from "./copilot-config";
import { retrievalChunksToCitations } from "./citations";
import { completeChat } from "./complete";
import {
  assertCopilotAccess,
  canAccessClientContext,
  resolveCopilotOrganizationId,
  type CopilotActor,
} from "./permissions";
import { buildCopilotMessages, buildInsufficientSourcesMessage } from "./prompts";
import {
  retrieveDocumentChunks,
  retrieveDocumentChunksAsStaff,
} from "./retrieval";
import { checkUserInputSafety, wrapDocumentContext } from "./safety";
import { persistToolExecution } from "./tool-executions";
import { executeCopilotTools } from "@/lib/ai-tools/registry";
import { formatToolResultsForPrompt, summarizeToolWarnings } from "@/lib/ai-tools/format-results";
import { planCopilotToolCalls } from "@/lib/ai-tools/planner";
import type {
  AgentRunOptions,
  AgentRunResult,
  CopilotChatResponse,
  RunCopilotChatInput,
  RunCopilotChatResult,
} from "./types";

export type CopilotAgentContext = {
  admin: SupabaseClient;
  actor: CopilotActor;
  /** Client session staff — prioritaire pour retrieval (RLS + auth.uid()). */
  userSupabase?: SupabaseClient;
};

export class CopilotNotReadyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CopilotNotReadyError";
  }
}

export class CopilotSafetyError extends Error {
  warnings: string[];

  constructor(message: string, warnings: string[] = []) {
    super(message);
    this.name = "CopilotSafetyError";
    this.warnings = warnings;
  }
}

async function resolveClientLabel(
  admin: SupabaseClient,
  clientId?: number
): Promise<string | null> {
  if (!clientId) return null;
  const { data } = await admin
    .from("clients")
    .select("name, raison_sociale")
    .eq("id", clientId)
    .maybeSingle();

  if (!data) return `Client #${clientId}`;
  const row = data as { name?: string | null; raison_sociale?: string | null };
  return (row.raison_sociale || row.name || `Client #${clientId}`).trim();
}

/**
 * Agent documentaire Phase 1 — RAG + génération (sans persistance).
 */
export async function runCopilotAgent(options: AgentRunOptions): Promise<AgentRunResult> {
  const warnings: string[] = [];

  const hasTools = Boolean(options.toolResultsBlock?.trim());
  if (!options.retrievalChunks.length && !hasTools) {
    return {
      answer: buildInsufficientSourcesMessage(),
      model: "none",
      provider: "openai",
      warnings: ["no_retrieval_results"],
    };
  }

  const contextBlock = options.retrievalChunks.length
    ? wrapDocumentContext(options.retrievalChunks)
    : "";
  const messages = buildCopilotMessages({
    userMessage: options.userMessage,
    contextBlock,
    toolResultsBlock: options.toolResultsBlock,
    history: options.history,
    domain: options.domain,
    clientLabel: options.clientLabel,
  });

  const config = getCopilotConfig();
  const started = Date.now();
  const result = await completeChat({
    messages,
    temperature: options.temperature ?? 0.25,
    maxTokens: options.maxTokens ?? config.maxOutputTokens,
    provider: options.provider,
  });
  const latencyMs = Date.now() - started;
  void latencyMs;

  return {
    answer: result.text.trim(),
    model: result.model,
    provider: result.provider,
    warnings,
    usage: result.usage,
  };
}

/**
 * Orchestration complète Copilot Phase 1 :
 * sécurité → conversation → RAG → agent → audit.
 */
export async function runCopilotChat(
  ctx: CopilotAgentContext,
  input: RunCopilotChatInput
): Promise<RunCopilotChatResult> {
  const started = Date.now();
  const warnings: string[] = [];

  assertCopilotAccess(ctx.actor);

  const ready = validateCopilotReady();
  if (!ready.ok) {
    throw new CopilotNotReadyError(ready.reason);
  }

  const safety = checkUserInputSafety(input.message);
  if (!safety.ok) {
    throw new CopilotSafetyError(safety.reason, safety.warnings);
  }

  if (input.clientId != null && !canAccessClientContext(ctx.actor, input.clientId)) {
    throw new CopilotSafetyError("Contexte client non autorisé.");
  }

  const conversation = await ensureConversation(ctx.admin, ctx.actor, {
    conversationId: input.conversationId,
    clientId: input.clientId,
    firstMessage: safety.sanitizedMessage,
    domain: input.domain ?? null,
  });

  const userMessageId = await persistUserMessage(
    ctx.admin,
    ctx.actor,
    conversation.id,
    safety.sanitizedMessage
  );

  const priorMessages = await loadConversationMessages(
    ctx.admin,
    ctx.actor,
    conversation.id,
    12
  );
  const history = messagesToChatHistory(
    priorMessages.filter((m) => m.id !== userMessageId)
  );

  const clientLabel = await resolveClientLabel(ctx.admin, input.clientId);

  let retrievalChunks;
  if (ctx.userSupabase) {
    retrievalChunks = await retrieveDocumentChunks(ctx.userSupabase, safety.sanitizedMessage, {
      domain: input.domain ?? null,
    });
  } else {
    retrievalChunks = await retrieveDocumentChunksAsStaff(
      ctx.admin,
      ctx.actor,
      safety.sanitizedMessage,
      { domain: input.domain ?? null }
    );
  }

  if (!retrievalChunks.length) {
    warnings.push("no_retrieval_results");
  }

  let toolResultsBlock = "";
  if (isCopilotToolsEnabled()) {
    try {
      const plan = await planCopilotToolCalls({
        userMessage: safety.sanitizedMessage,
        clientId: input.clientId,
        clientLabel,
      });

      if (plan.toolCalls.length) {
        const orgId = resolveCopilotOrganizationId(ctx.actor);
        const executed = await executeCopilotTools(plan.toolCalls, {
          admin: ctx.admin,
          actor: ctx.actor,
          organizationId: orgId,
          conversationId: conversation.id,
          clientId: input.clientId,
        });

        toolResultsBlock = formatToolResultsForPrompt(executed);
        warnings.push(...summarizeToolWarnings(executed));

        for (const entry of executed) {
          await persistToolExecution(ctx.admin, ctx.actor, {
            conversationId: conversation.id,
            clientId: input.clientId,
            toolName: entry.name,
            arguments: entry.arguments,
            resultSummary: entry.result.summary,
            status: entry.result.ok ? "executed" : "failed",
            errorMessage: entry.result.error ?? null,
          });
        }
      }
    } catch {
      warnings.push("tool_planning_failed");
    }
  }

  const agentResult = await runCopilotAgent({
    userMessage: safety.sanitizedMessage,
    retrievalChunks,
    toolResultsBlock,
    history,
    domain: input.domain ?? null,
    clientLabel,
  });

  warnings.push(...agentResult.warnings);
  const citations = retrievalChunksToCitations(retrievalChunks);
  const latencyMs = Date.now() - started;

  const assistantMessageId = await persistAssistantMessage(ctx.admin, ctx.actor, {
    conversationId: conversation.id,
    content: agentResult.answer,
    model: agentResult.model,
    provider: agentResult.provider,
    tokenUsage: agentResult.usage
      ? {
          prompt_tokens: agentResult.usage.promptTokens,
          completion_tokens: agentResult.usage.completionTokens,
          total_tokens: agentResult.usage.totalTokens,
        }
      : undefined,
    latencyMs,
    citations,
  });

  const response: CopilotChatResponse = {
    conversationId: conversation.id,
    messageId: assistantMessageId,
    answer: agentResult.answer,
    sources: citations,
    suggestedActions: [],
    requiresApproval: false,
    warnings,
  };

  return {
    ...response,
    latencyMs,
    userMessageId,
  };
}
