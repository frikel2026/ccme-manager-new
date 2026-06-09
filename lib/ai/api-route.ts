import { NextResponse } from "next/server";
import type { StaffAdminContext } from "@/lib/api/auth";
import { requireStaffAdminApi } from "@/lib/api/auth";
import { apiError } from "@/lib/api/response";
import type { StaffSession } from "@/lib/auth/require-staff";
import { createClient } from "@/lib/supabase/server";
import {
  CopilotAccessDeniedError,
  type CopilotActor,
} from "./permissions";
import { isCopilotEnabled } from "./copilot-config";
import {
  CopilotConversationError,
} from "./audit";
import {
  CopilotNotReadyError,
  CopilotSafetyError,
} from "./agent";
import { IngestPermissionError } from "./ingest/pipeline";
import type { AiDocumentDomain } from "./types";

export const AI_DOCUMENT_DOMAINS: readonly AiDocumentDomain[] = [
  "general",
  "comptabilite",
  "fiscal",
  "paie",
  "juridique",
  "constitution",
  "administration",
  "missions",
  "obligations",
] as const;

const DOMAIN_SET = new Set<string>(AI_DOCUMENT_DOMAINS);

export function parseAiDocumentDomain(raw: unknown): AiDocumentDomain | null {
  const value = String(raw ?? "").trim().toLowerCase();
  if (!value) return null;
  return DOMAIN_SET.has(value) ? (value as AiDocumentDomain) : null;
}

export function toCopilotActor(session: StaffSession): CopilotActor {
  return {
    userId: session.userId,
    role: session.role,
    organizationId: session.organizationId,
  };
}

export type CopilotStaffContext = StaffAdminContext & {
  actor: CopilotActor;
};

export async function requireCopilotStaffApi(): Promise<
  CopilotStaffContext | { error: NextResponse }
> {
  const ctx = await requireStaffAdminApi();
  if ("error" in ctx) return ctx;

  if (!isCopilotEnabled()) {
    return {
      error: apiError("CCME Copilot désactivé (AI_AGENT_ENABLED=false).", 503, "copilot_disabled"),
    };
  }

  return {
    ...ctx,
    actor: toCopilotActor(ctx.session),
  };
}

/** Contexte agent : admin + session staff + client Supabase user (retrieval RLS). */
export async function buildCopilotAgentContext(
  ctx: CopilotStaffContext
): Promise<{
  admin: CopilotStaffContext["admin"];
  actor: CopilotActor;
  userSupabase?: Awaited<ReturnType<typeof createClient>>;
}> {
  try {
    const userSupabase = await createClient();
    return { admin: ctx.admin, actor: ctx.actor, userSupabase };
  } catch {
    return { admin: ctx.admin, actor: ctx.actor };
  }
}

export function mapCopilotApiError(err: unknown): NextResponse {
  if (err instanceof CopilotSafetyError) {
    return apiError(err.message, 400, "copilot_safety");
  }
  if (err instanceof CopilotNotReadyError) {
    return apiError(err.message, 503, "copilot_not_ready");
  }
  if (err instanceof CopilotAccessDeniedError) {
    return apiError(err.message, 403, "forbidden");
  }
  if (err instanceof CopilotConversationError) {
    return apiError(err.message, err.code === "not_found" ? 404 : 403, err.code);
  }
  if (err instanceof IngestPermissionError) {
    return apiError(err.message, 403, "forbidden");
  }
  const message = err instanceof Error ? err.message : "Erreur serveur";
  return apiError(message, 500, "internal_error");
}
