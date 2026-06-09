import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";
import { runCopilotChat } from "@/lib/ai/agent";
import {
  buildCopilotAgentContext,
  mapCopilotApiError,
  parseAiDocumentDomain,
  requireCopilotStaffApi,
} from "@/lib/ai/api-route";

export const runtime = "nodejs";
export const maxDuration = 120;

type ChatBody = {
  conversationId?: string;
  message?: string;
  clientId?: number;
  domain?: string;
};

export const POST = withApiHandler(async (request) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const parsed = await parseJsonBody<ChatBody>(request);
  if ("error" in parsed) return parsed.error;

  const message = String(parsed.data.message ?? "").trim();
  if (message.length < 3) {
    return apiError("Le message doit contenir au moins 3 caractères.", 400, "message_too_short");
  }

  const domain = parseAiDocumentDomain(parsed.data.domain);
  if (parsed.data.domain != null && parsed.data.domain !== "" && !domain) {
    return apiError("Domaine documentaire invalide.", 400, "invalid_domain");
  }

  const clientIdRaw = parsed.data.clientId;
  const clientId =
    clientIdRaw != null && Number.isFinite(Number(clientIdRaw))
      ? Number(clientIdRaw)
      : undefined;

  try {
    const agentCtx = await buildCopilotAgentContext(ctx);
    const result = await runCopilotChat(agentCtx, {
      conversationId: parsed.data.conversationId,
      message,
      clientId,
      domain: domain ?? undefined,
    });

    return apiOk({
      conversationId: result.conversationId,
      messageId: result.messageId,
      userMessageId: result.userMessageId,
      answer: result.answer,
      sources: result.sources,
      suggestedActions: result.suggestedActions,
      requiresApproval: result.requiresApproval,
      warnings: result.warnings,
      latencyMs: result.latencyMs,
    });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});
