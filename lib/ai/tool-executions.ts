import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCopilotOrganizationId, type CopilotActor } from "./permissions";
import type { CopilotToolName } from "@/lib/ai-tools/types";

export type PersistToolExecutionInput = {
  conversationId?: string;
  messageId?: string;
  clientId?: number;
  toolName: CopilotToolName | string;
  arguments: Record<string, unknown>;
  resultSummary?: string | null;
  status: "executed" | "failed" | "cancelled";
  errorMessage?: string | null;
};

export async function persistToolExecution(
  admin: SupabaseClient,
  actor: CopilotActor,
  input: PersistToolExecutionInput
): Promise<string | undefined> {
  const orgId = resolveCopilotOrganizationId(actor);

  const { data, error } = await admin
    .from("ai_tool_executions")
    .insert({
      organization_id: orgId,
      conversation_id: input.conversationId ?? null,
      message_id: input.messageId ?? null,
      user_id: actor.userId,
      client_id: input.clientId ?? null,
      tool_name: input.toolName,
      arguments: input.arguments,
      result_summary: input.resultSummary ?? null,
      status: input.status,
      requires_approval: false,
      executed_at: new Date().toISOString(),
      error_message: input.errorMessage ?? null,
    })
    .select("id")
    .single();

  if (error) {
    console.warn("[copilot] ai_tool_executions insert:", error.message);
    return undefined;
  }

  return (data as { id: string }).id;
}
