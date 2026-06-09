import type { SupabaseClient } from "@supabase/supabase-js";
import type { CopilotActor } from "@/lib/ai/permissions";

/** Outils lecture seule Phase 2. */
export type CopilotToolName =
  | "search_clients"
  | "get_client"
  | "list_client_obligations"
  | "list_client_dossiers";

export type CopilotToolParameterSchema = {
  type: "object";
  properties: Record<
    string,
    {
      type: "string" | "number" | "boolean";
      description: string;
    }
  >;
  required?: string[];
};

export type CopilotToolDefinition = {
  name: CopilotToolName;
  description: string;
  parameters: CopilotToolParameterSchema;
  readOnly: true;
};

export type ToolExecutionContext = {
  admin: SupabaseClient;
  actor: CopilotActor;
  organizationId: string;
  conversationId?: string;
  messageId?: string;
  clientId?: number;
};

export type ToolExecutionResult = {
  ok: boolean;
  summary: string;
  data?: unknown;
  error?: string;
};

export type PlannedToolCall = {
  name: CopilotToolName;
  arguments: Record<string, unknown>;
};

export type ToolPlanResult = {
  toolCalls: PlannedToolCall[];
  reasoning?: string;
};

export type ExecutedToolResult = {
  name: CopilotToolName;
  arguments: Record<string, unknown>;
  executionId?: string;
  result: ToolExecutionResult;
};
