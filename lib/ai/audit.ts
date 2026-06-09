import type { SupabaseClient } from "@supabase/supabase-js";
import { retrievalChunksToCitations } from "./citations";
import {
  canReadConversation,
  resolveCopilotOrganizationId,
  type CopilotActor,
} from "./permissions";
import type {
  AiDocumentDomain,
  ChatMessage,
  CopilotCitation,
  CopilotConversationRecord,
  CopilotMessageRecord,
  RetrievalChunk,
} from "./types";

export class CopilotConversationError extends Error {
  code: "not_found" | "forbidden";

  constructor(message: string, code: "not_found" | "forbidden") {
    super(message);
    this.name = "CopilotConversationError";
    this.code = code;
  }
}

type ConversationRow = {
  id: string;
  organization_id: string;
  user_id: string;
  client_id: number | null;
  title: string;
  status: string;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  model: string | null;
  created_at: string;
};

export function mapConversationRow(row: ConversationRow): CopilotConversationRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    userId: row.user_id,
    clientId: row.client_id,
    title: row.title,
    status: row.status === "archived" ? "archived" : "active",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMessageRow(row: MessageRow): CopilotMessageRecord {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role as CopilotMessageRecord["role"],
    content: row.content,
    model: row.model,
    createdAt: row.created_at,
  };
}

export function deriveConversationTitle(message: string): string {
  const line = message.trim().split("\n")[0] ?? "Nouvelle conversation";
  const title = line.length > 80 ? `${line.slice(0, 77)}…` : line;
  return title || "Nouvelle conversation";
}

export function messagesToChatHistory(messages: CopilotMessageRecord[]): ChatMessage[] {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));
}

async function getConversationRow(
  admin: SupabaseClient,
  conversationId: string
): Promise<ConversationRow | null> {
  const { data, error } = await admin
    .from("ai_conversations")
    .select("id, organization_id, user_id, client_id, title, status, created_at, updated_at")
    .eq("id", conversationId)
    .maybeSingle();

  if (error) {
    throw new Error(`ai_conversations : ${error.message}`);
  }
  return (data as ConversationRow | null) ?? null;
}

function assertConversationAccess(actor: CopilotActor, row: ConversationRow): void {
  const orgId = resolveCopilotOrganizationId(actor);
  if (row.organization_id !== orgId) {
    throw new CopilotConversationError("Conversation introuvable.", "not_found");
  }
  if (!canReadConversation(actor, row.user_id)) {
    throw new CopilotConversationError("Accès conversation refusé.", "forbidden");
  }
}

/** Crée ou charge une conversation (vérifie propriété / admin). */
export async function ensureConversation(
  admin: SupabaseClient,
  actor: CopilotActor,
  input: {
    conversationId?: string;
    clientId?: number;
    firstMessage?: string;
    domain?: AiDocumentDomain | null;
  }
): Promise<CopilotConversationRecord> {
  const orgId = resolveCopilotOrganizationId(actor);

  if (input.conversationId) {
    const row = await getConversationRow(admin, input.conversationId);
    if (!row) {
      throw new CopilotConversationError("Conversation introuvable.", "not_found");
    }
    assertConversationAccess(actor, row);
    return mapConversationRow(row);
  }

  const title = input.firstMessage
    ? deriveConversationTitle(input.firstMessage)
    : "Nouvelle conversation";

  const { data, error } = await admin
    .from("ai_conversations")
    .insert({
      organization_id: orgId,
      user_id: actor.userId,
      client_id: input.clientId ?? null,
      title,
      context_metadata: {
        domain: input.domain ?? null,
      },
    })
    .select("id, organization_id, user_id, client_id, title, status, created_at, updated_at")
    .single();

  if (error || !data) {
    throw new Error(`ai_conversations : ${error?.message ?? "création impossible"}`);
  }

  return mapConversationRow(data as ConversationRow);
}

export async function loadConversationMessages(
  admin: SupabaseClient,
  actor: CopilotActor,
  conversationId: string,
  limit = 12
): Promise<CopilotMessageRecord[]> {
  const row = await getConversationRow(admin, conversationId);
  if (!row) {
    throw new CopilotConversationError("Conversation introuvable.", "not_found");
  }
  assertConversationAccess(actor, row);

  const { data, error } = await admin
    .from("ai_messages")
    .select("id, conversation_id, role, content, model, created_at")
    .eq("conversation_id", conversationId)
    .in("role", ["user", "assistant"])
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    throw new Error(`ai_messages : ${error.message}`);
  }

  return ((data ?? []) as MessageRow[]).map(mapMessageRow);
}

export async function persistUserMessage(
  admin: SupabaseClient,
  actor: CopilotActor,
  conversationId: string,
  content: string
): Promise<string> {
  const orgId = resolveCopilotOrganizationId(actor);
  const { data, error } = await admin
    .from("ai_messages")
    .insert({
      organization_id: orgId,
      conversation_id: conversationId,
      user_id: actor.userId,
      role: "user",
      content,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(`ai_messages (user) : ${error?.message ?? "insertion impossible"}`);
  }

  await touchConversation(admin, conversationId);
  return data.id as string;
}

export async function persistAssistantMessage(
  admin: SupabaseClient,
  actor: CopilotActor,
  input: {
    conversationId: string;
    content: string;
    model: string | null;
    provider?: string;
    tokenUsage?: Record<string, number>;
    latencyMs?: number;
    retrievalChunks?: RetrievalChunk[];
    citations?: CopilotCitation[];
  }
): Promise<string> {
  const orgId = resolveCopilotOrganizationId(actor);
  const tokenUsage = {
    ...(input.tokenUsage ?? {}),
    ...(input.provider ? { provider: input.provider } : {}),
  };

  const { data, error } = await admin
    .from("ai_messages")
    .insert({
      organization_id: orgId,
      conversation_id: input.conversationId,
      user_id: actor.userId,
      role: "assistant",
      content: input.content,
      model: input.model,
      token_usage: tokenUsage,
      latency_ms: input.latencyMs ?? null,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(`ai_messages (assistant) : ${error?.message ?? "insertion impossible"}`);
  }

  const messageId = data.id as string;
  const citations =
    input.citations ??
    (input.retrievalChunks ? retrievalChunksToCitations(input.retrievalChunks) : []);

  if (citations.length) {
    await persistMessageSources(admin, orgId, messageId, citations);
  }

  await touchConversation(admin, input.conversationId);
  return messageId;
}

export async function persistMessageSources(
  admin: SupabaseClient,
  organizationId: string,
  messageId: string,
  citations: CopilotCitation[]
): Promise<void> {
  const rows = citations.map((cite) => ({
    organization_id: organizationId,
    message_id: messageId,
    document_id: cite.documentId,
    chunk_id: cite.chunkId,
    similarity_score: cite.similarity,
    citation_label: cite.citationLabel,
  }));

  const { error } = await admin.from("ai_message_sources").insert(rows);
  if (error) {
    throw new Error(`ai_message_sources : ${error.message}`);
  }
}

export async function touchConversation(
  admin: SupabaseClient,
  conversationId: string
): Promise<void> {
  await admin
    .from("ai_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId);
}

export type CopilotMessageWithSources = CopilotMessageRecord & {
  sources: CopilotCitation[];
};

export type CopilotConversationDetail = {
  conversation: CopilotConversationRecord;
  messages: CopilotMessageWithSources[];
};

export async function getConversationDetail(
  admin: SupabaseClient,
  actor: CopilotActor,
  conversationId: string
): Promise<CopilotConversationDetail> {
  const row = await getConversationRow(admin, conversationId);
  if (!row) {
    throw new CopilotConversationError("Conversation introuvable.", "not_found");
  }
  assertConversationAccess(actor, row);

  const messages = await loadConversationMessages(admin, actor, conversationId, 100);
  const assistantIds = messages.filter((m) => m.role === "assistant").map((m) => m.id);

  const sourcesByMessage = new Map<string, CopilotCitation[]>();
  if (assistantIds.length) {
    const { data, error } = await admin
      .from("ai_message_sources")
      .select(
        "message_id, document_id, chunk_id, similarity_score, citation_label"
      )
      .in("message_id", assistantIds);

    if (error) {
      throw new Error(`ai_message_sources : ${error.message}`);
    }

    for (const src of data ?? []) {
      const rowSrc = src as {
        message_id: string;
        document_id: string;
        chunk_id: string | null;
        similarity_score: number | null;
        citation_label: string | null;
      };
      const list = sourcesByMessage.get(rowSrc.message_id) ?? [];
      list.push({
        documentId: rowSrc.document_id,
        chunkId: rowSrc.chunk_id,
        title: rowSrc.citation_label?.split(" — ")[0] ?? "Document",
        version: null,
        section: null,
        page: null,
        similarity: rowSrc.similarity_score ?? 0,
        citationLabel: rowSrc.citation_label ?? "Source",
      });
      sourcesByMessage.set(rowSrc.message_id, list);
    }
  }

  return {
    conversation: mapConversationRow(row),
    messages: messages.map((m) => ({
      ...m,
      sources: sourcesByMessage.get(m.id) ?? [],
    })),
  };
}

export async function updateConversation(
  admin: SupabaseClient,
  actor: CopilotActor,
  conversationId: string,
  patch: { title?: string; status?: "active" | "archived" }
): Promise<CopilotConversationRecord> {
  const row = await getConversationRow(admin, conversationId);
  if (!row) {
    throw new CopilotConversationError("Conversation introuvable.", "not_found");
  }
  assertConversationAccess(actor, row);

  const role = actor.role;
  if (row.user_id !== actor.userId && role !== "super_admin" && role !== "admin") {
    throw new CopilotConversationError("Modification refusée.", "forbidden");
  }

  const updates: Record<string, string> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.title?.trim()) updates.title = patch.title.trim();
  if (patch.status) updates.status = patch.status;

  const { data, error } = await admin
    .from("ai_conversations")
    .update(updates)
    .eq("id", conversationId)
    .select("id, organization_id, user_id, client_id, title, status, created_at, updated_at")
    .single();

  if (error || !data) {
    throw new Error(`ai_conversations : ${error?.message ?? "mise à jour impossible"}`);
  }

  return mapConversationRow(data as ConversationRow);
}

export async function listConversationsForActor(
  admin: SupabaseClient,
  actor: CopilotActor,
  limit = 30
): Promise<CopilotConversationRecord[]> {
  const orgId = resolveCopilotOrganizationId(actor);
  let query = admin
    .from("ai_conversations")
    .select("id, organization_id, user_id, client_id, title, status, created_at, updated_at")
    .eq("organization_id", orgId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  const role = actor.role;
  if (role !== "super_admin" && role !== "admin") {
    query = query.eq("user_id", actor.userId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`ai_conversations : ${error.message}`);
  }

  return ((data ?? []) as ConversationRow[]).map(mapConversationRow);
}
