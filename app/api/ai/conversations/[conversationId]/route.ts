import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";
import {
  getConversationDetail,
  updateConversation,
} from "@/lib/ai/audit";
import { mapCopilotApiError, requireCopilotStaffApi } from "@/lib/ai/api-route";

export const runtime = "nodejs";

type PatchBody = {
  title?: string;
  status?: "active" | "archived";
};

export const GET = withApiHandler(async (_request, { params }) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const conversationId = params?.conversationId;
  if (!conversationId) {
    return apiError("Identifiant conversation manquant.", 400, "missing_id");
  }

  try {
    const detail = await getConversationDetail(ctx.admin, ctx.actor, conversationId);
    return apiOk(detail);
  } catch (err) {
    return mapCopilotApiError(err);
  }
});

export const PATCH = withApiHandler(async (request, { params }) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const conversationId = params?.conversationId;
  if (!conversationId) {
    return apiError("Identifiant conversation manquant.", 400, "missing_id");
  }

  const parsed = await parseJsonBody<PatchBody>(request);
  if ("error" in parsed) return parsed.error;

  if (!parsed.data.title?.trim() && !parsed.data.status) {
    return apiError("Aucune modification fournie (title ou status).", 400, "empty_patch");
  }

  if (parsed.data.status && parsed.data.status !== "active" && parsed.data.status !== "archived") {
    return apiError("Statut invalide (active ou archived).", 400, "invalid_status");
  }

  try {
    const conversation = await updateConversation(ctx.admin, ctx.actor, conversationId, {
      title: parsed.data.title,
      status: parsed.data.status,
    });
    return apiOk({ conversation });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});

export const DELETE = withApiHandler(async (_request, { params }) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const conversationId = params?.conversationId;
  if (!conversationId) {
    return apiError("Identifiant conversation manquant.", 400, "missing_id");
  }

  try {
    const conversation = await updateConversation(ctx.admin, ctx.actor, conversationId, {
      status: "archived",
    });
    return apiOk({ conversation });
  } catch (err) {
    return mapCopilotApiError(err);
  }
});
