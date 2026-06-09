import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";
import { resolveCopilotOrganizationId } from "@/lib/ai/permissions";
import { requireCopilotStaffApi } from "@/lib/ai/api-route";

export const runtime = "nodejs";

type FeedbackBody = {
  messageId?: string;
  conversationId?: string;
  rating?: number;
  comment?: string;
};

export const POST = withApiHandler(async (request) => {
  const ctx = await requireCopilotStaffApi();
  if ("error" in ctx) return ctx.error;

  const parsed = await parseJsonBody<FeedbackBody>(request);
  if ("error" in parsed) return parsed.error;

  const messageId = String(parsed.data.messageId ?? "").trim();
  if (!messageId) {
    return apiError("messageId requis.", 400, "message_id_required");
  }

  const ratingRaw = parsed.data.rating;
  if (ratingRaw == null || !Number.isFinite(Number(ratingRaw))) {
    return apiError("rating requis (-1 à 5).", 400, "rating_required");
  }

  const rating = Math.round(Number(ratingRaw));
  if (rating < -1 || rating > 5) {
    return apiError("rating doit être entre -1 et 5.", 400, "invalid_rating");
  }

  const orgId = resolveCopilotOrganizationId(ctx.actor);
  const comment = parsed.data.comment?.trim() || null;
  const conversationId = parsed.data.conversationId?.trim() || null;

  const { data: message, error: messageError } = await ctx.admin
    .from("ai_messages")
    .select("id, conversation_id")
    .eq("id", messageId)
    .eq("organization_id", orgId)
    .maybeSingle();

  if (messageError) {
    return apiError(messageError.message, 500, "db_error");
  }
  if (!message) {
    return apiError("Message introuvable.", 404, "not_found");
  }

  const { data, error } = await ctx.admin
    .from("ai_feedback")
    .insert({
      organization_id: orgId,
      message_id: messageId,
      conversation_id: conversationId ?? message.conversation_id,
      user_id: ctx.actor.userId,
      rating,
      comment,
    })
    .select("id, rating, comment, created_at")
    .single();

  if (error) {
    return apiError(error.message, 500, "db_error");
  }

  return apiOk({ feedback: data });
});
