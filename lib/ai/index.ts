export {
  completeChat,
  AiNotConfiguredError,
  isAnyAiProviderConfigured,
  isProviderConfigured,
  getDefaultAiProvider,
  listAiProviderStatuses,
  parseAiProviderId,
} from "./complete";
export type {
  ChatMessage,
  AiProviderId,
  AiProviderStatus,
  AiDocumentDomain,
  CopilotCitation,
  CopilotChatRequest,
  CopilotChatResponse,
  CopilotConversationRecord,
  CopilotMessageRecord,
  RunCopilotChatInput,
  RunCopilotChatResult,
  RetrievalChunk,
  SafetyCheckResult,
} from "./types";
export {
  enhanceConsultationWithAi,
  recommendConsultationWithAi,
} from "./legal-consultation";
export { draftLegalDocumentWithAi } from "./draft-legal-document";

/** CCME Copilot interne (Phase 1) */
export {
  getCopilotConfig,
  getCopilotOrganizationId,
  getMaxToolCallsPerTurn,
  isCopilotEnabled,
  isCopilotToolsEnabled,
  validateCopilotReady,
} from "./copilot-config";
export { persistToolExecution } from "./tool-executions";
export {
  generateAnswer,
  generateEmbedding,
  summarizeText,
  classifyDocument,
  runAgent,
} from "./provider";
export {
  runCopilotChat,
  runCopilotAgent,
  CopilotNotReadyError,
  CopilotSafetyError,
} from "./agent";
export type { CopilotAgentContext } from "./agent";
export {
  ensureConversation,
  loadConversationMessages,
  persistUserMessage,
  persistAssistantMessage,
  persistMessageSources,
  listConversationsForActor,
  getConversationDetail,
  updateConversation,
  deriveConversationTitle,
  CopilotConversationError,
} from "./audit";
export type { CopilotConversationDetail, CopilotMessageWithSources } from "./audit";
export {
  requireCopilotStaffApi,
  buildCopilotAgentContext,
  mapCopilotApiError,
  parseAiDocumentDomain,
  toCopilotActor,
  AI_DOCUMENT_DOMAINS,
} from "./api-route";
export type { CopilotStaffContext } from "./api-route";
export {
  assertCopilotAccess,
  canUseCopilot,
  canIngestDocuments,
  canReadConversation,
  CopilotAccessDeniedError,
} from "./permissions";
export { checkUserInputSafety, wrapDocumentContext, truncateToTokenBudget } from "./safety";
export {
  COPILOT_SYSTEM_PROMPT,
  buildCopilotMessages,
  buildInsufficientSourcesMessage,
} from "./prompts";
export {
  formatCitationLabel,
  retrievalChunksToCitations,
  mergeDuplicateCitations,
} from "./citations";
export {
  retrieveDocumentChunks,
  retrieveDocumentChunksAsStaff,
  searchDocumentChunks,
  mapRpcRowToRetrievalChunk,
} from "./retrieval";
export type { RetrievalOptions } from "./retrieval";
export { chunkText } from "./ingest/chunk-text";
export type { ChunkTextOptions } from "./ingest/chunk-text";
export { extractText } from "./ingest/extract-text";
export type { ExtractTextInput, ExtractTextResult } from "./ingest/extract-text";
export { ingestDocument, IngestPermissionError } from "./ingest/pipeline";
export {
  bridgeRagLegacyToAiDocuments,
} from "./ingest/bridge-rag-legacy";
export type {
  TextChunk,
  IngestDocumentInput,
  IngestDocumentResult,
  AiDocumentSourceType,
} from "./types";

/** Phase 2 — outils lecture seule */
export {
  listCopilotToolDefinitions,
  executeCopilotTools,
  isCopilotToolName,
} from "@/lib/ai-tools/registry";
export { planCopilotToolCalls } from "@/lib/ai-tools/planner";
export type {
  CopilotToolName,
  CopilotToolDefinition,
  ToolExecutionResult,
  ExecutedToolResult,
} from "@/lib/ai-tools/types";
