export type AiProviderId = "openai" | "chatgpt" | "claude" | "copilot365";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type CompleteChatOptions = {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  /** Force un fournisseur (sinon AI_PROVIDER ou premier disponible). */
  provider?: AiProviderId;
};

export type CompleteChatResult = {
  text: string;
  model: string;
  provider: AiProviderId;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

export type AiProviderStatus = {
  id: AiProviderId;
  label: string;
  configured: boolean;
  model: string | null;
  endpointHint: string | null;
};

/** Domaines documentaires CCME Copilot (alignés sur ai_documents.domain). */
export type AiDocumentDomain =
  | "general"
  | "comptabilite"
  | "fiscal"
  | "paie"
  | "juridique"
  | "constitution"
  | "administration"
  | "missions"
  | "obligations";

export type AiDocumentStatus = "draft" | "validated" | "archived" | "rejected";

export type AiConfidentialityLevel =
  | "public"
  | "internal"
  | "restricted"
  | "confidential";

/** Passage RAG retourné par search_ai_document_chunks. */
export type RetrievalChunk = {
  documentId: string;
  chunkId: string;
  title: string;
  content: string;
  sourceUrl: string | null;
  version: string | null;
  sectionTitle: string | null;
  pageNumber: number | null;
  domain: AiDocumentDomain;
  similarity: number;
};

/** Citation affichée dans la réponse Copilot. */
export type CopilotCitation = {
  documentId: string;
  chunkId: string | null;
  title: string;
  version: string | null;
  section: string | null;
  page: number | null;
  similarity: number;
  citationLabel: string;
};

export type CopilotChatRequest = {
  conversationId?: string;
  message: string;
  clientId?: number;
  domain?: AiDocumentDomain;
};

export type CopilotChatResponse = {
  conversationId: string;
  messageId: string;
  answer: string;
  sources: CopilotCitation[];
  suggestedActions: [];
  requiresApproval: false;
  warnings: string[];
};

export type SafetyCheckResult =
  | { ok: true; sanitizedMessage: string }
  | { ok: false; reason: string; warnings: string[] };

export type GenerateAnswerOptions = {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  provider?: AiProviderId;
};

export type AgentRunOptions = {
  userMessage: string;
  retrievalChunks: RetrievalChunk[];
  /** Données outils Phase 2 (<<<APP_DATA>>>). */
  toolResultsBlock?: string;
  history?: ChatMessage[];
  domain?: AiDocumentDomain | null;
  clientLabel?: string | null;
  temperature?: number;
  maxTokens?: number;
  provider?: AiProviderId;
};

export type AgentRunResult = {
  answer: string;
  model: string;
  provider: AiProviderId;
  warnings: string[];
  usage?: CompleteChatResult["usage"];
};

export type ClassifyDocumentResult = {
  label: string;
  confidence: "high" | "medium" | "low";
};

export type TextChunk = {
  chunkIndex: number;
  content: string;
  tokenCount: number;
  sectionTitle?: string | null;
  pageNumber?: number | null;
};

export type AiDocumentSourceType =
  | "manual"
  | "upload"
  | "ged"
  | "legal_master"
  | "document_template"
  | "rag_legacy"
  | "sharepoint";

export type IngestDocumentInput = {
  title: string;
  text?: string;
  buffer?: Buffer;
  mimeType?: string | null;
  fileName?: string | null;
  domain?: AiDocumentDomain;
  sourceType?: AiDocumentSourceType;
  sourceId?: string | null;
  sourceUrl?: string | null;
  version?: string | null;
  /** draft par défaut ; validated si manager et autoValidate=true */
  status?: AiDocumentStatus;
  autoValidate?: boolean;
  allowedRoles?: string[];
  effectiveDate?: string | null;
};

export type IngestDocumentResult = {
  documentId: string;
  jobId: string;
  chunkCount: number;
  contentHash: string;
  status: AiDocumentStatus;
};

export type IngestJobStatus = "queued" | "processing" | "done" | "failed" | "cancelled";

export type CopilotConversationRecord = {
  id: string;
  organizationId: string;
  userId: string;
  clientId: number | null;
  title: string;
  status: "active" | "archived";
  createdAt: string;
  updatedAt: string;
};

export type CopilotMessageRecord = {
  id: string;
  conversationId: string;
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  model: string | null;
  createdAt: string;
};

export type RunCopilotChatInput = CopilotChatRequest;

export type RunCopilotChatResult = CopilotChatResponse & {
  latencyMs: number;
  userMessageId: string;
};
