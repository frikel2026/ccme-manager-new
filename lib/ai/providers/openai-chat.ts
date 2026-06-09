import type { AiProviderId, CompleteChatOptions, CompleteChatResult } from "../types";

type OpenAiChatResponse = {
  model?: string;
  choices?: Array<{ message?: { content?: string | null } }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: { message?: string };
};

export type OpenAiCompatibleCredentials = {
  apiKey: string;
  baseURL: string;
  model: string;
  maxTokens: number;
  providerId: AiProviderId;
  errorLabel: string;
};

/** API Chat Completions OpenAI (utilisée aussi par ChatGPT). */
export async function completeOpenAiCompatible(
  creds: OpenAiCompatibleCredentials,
  options: CompleteChatOptions
): Promise<CompleteChatResult> {
  const base = creds.baseURL.replace(/\/$/, "");

  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${creds.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: creds.model,
      messages: options.messages,
      temperature: options.temperature ?? 0.35,
      max_tokens: options.maxTokens ?? Math.min(creds.maxTokens, 8192),
      ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  const data = (await res.json()) as OpenAiChatResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `${creds.errorLabel} HTTP ${res.status}`);
  }

  const text = data.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error(`Réponse ${creds.errorLabel} vide.`);

  return {
    text,
    model: data.model ?? creds.model,
    provider: creds.providerId,
    usage: data.usage
      ? {
          promptTokens: data.usage.prompt_tokens ?? 0,
          completionTokens: data.usage.completion_tokens ?? 0,
          totalTokens: data.usage.total_tokens ?? 0,
        }
      : undefined,
  };
}
