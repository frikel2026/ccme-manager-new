import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";
import {
  ensureConversation,
  listConversationsForActor,
  updateConversation,
} from "@/lib/ai/audit";
import {
  mapCopilotApiError,
  parseAiDocumentDomain,
  requireCopilotStaffApi,
} from "@/lib/ai/api-route";

export const runtime = "nodejs";

type CreateConversationBody = {
  title?: string;
  clientId?: number;
  domain?: string;
};

export const GET = withApiHandler(async (request) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const limitRaw = new URL(request.url).searchParams.get("limit");
  const limit = limitRaw ? Math.min(50, Math.max(1, Number(limitRaw) || 30)) : 30;

  try {
    const conversations = await listConversationsForActor(ctx.admin, ctx.actor, limit);
    return apiOk({ conversations });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});

export const POST = withApiHandler(async (request) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const parsed = await parseJsonBody<CreateConversationBody>(request);
  if ("error" in parsed) return parsed.error;

  const domain = parseAiDocumentDomain(parsed.data.domain);
  if (parsed.data.domain != null && parsed.data.domain !== "" && !domain) {
    return apiError("Domaine documentaire invalide.", 400, "invalid_domain");
  }

  const clientId =
    parsed.data.clientId != null && Number.isFinite(Number(parsed.data.clientId))
      ? Number(parsed.data.clientId)
      : undefined;

  try {
    const conversation = await ensureConversation(ctx.admin, ctx.actor, {
      clientId,
      domain: domain ?? null,
      firstMessage: parsed.data.title?.trim() || undefined,
    });

    if (parsed.data.title?.trim()) {
      return apiOk({
        conversation: await updateConversation(ctx.admin, ctx.actor, conversation.id, {
          title: parsed.data.title.trim(),
        }),
      });
    }

    return apiOk({ conversation });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});
