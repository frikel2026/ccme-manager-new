import { completeChat } from "@/lib/ai/complete";
import { getCopilotConfig, getMaxToolCallsPerTurn } from "@/lib/ai/copilot-config";
import {
  buildToolCatalogForPrompt,
  isCopilotToolName,
} from "./registry";
import type { PlannedToolCall, ToolPlanResult } from "./types";

const PLANNER_SYSTEM = `Tu es le planificateur d'outils CCME Copilot (Phase 2).
Tu décides quels outils lecture seule appeler pour répondre à la question du collaborateur.
Tu ne modifies jamais de données. Tu n'inventes pas d'identifiants.

Outils disponibles :
{{TOOLS}}

Réponds UNIQUEMENT en JSON :
{
  "toolCalls": [{ "name": "search_clients", "arguments": { "query": "..." } }],
  "reasoning": "courte justification"
}

Règles :
- Maximum {{MAX}} appels d'outils.
- Si la question ne nécessite pas de données applicatives (client, obligation, dossier), renvoie "toolCalls": [].
- Si un clientId de contexte est fourni, privilégie get_client / list_client_obligations / list_client_dossiers plutôt que search_clients.
- Pour trouver un client par nom, utilise search_clients puis get_client si besoin.`;

export async function planCopilotToolCalls(input: {
  userMessage: string;
  clientId?: number;
  clientLabel?: string | null;
}): Promise<ToolPlanResult> {
  const maxTools = getMaxToolCallsPerTurn();
  const config = getCopilotConfig();

  const system = PLANNER_SYSTEM.replace("{{TOOLS}}", buildToolCatalogForPrompt()).replace(
    "{{MAX}}",
    String(maxTools)
  );

  const contextHints = [
    input.clientId != null ? `clientId contexte : ${input.clientId}` : null,
    input.clientLabel ? `client contexte : ${input.clientLabel}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const result = await completeChat({
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: [contextHints, `Question : ${input.userMessage.trim()}`].filter(Boolean).join("\n\n"),
      },
    ],
    temperature: 0,
    maxTokens: 500,
    jsonMode: true,
    provider: config.provider ?? undefined,
  });

  try {
    const parsed = JSON.parse(result.text) as {
      toolCalls?: Array<{ name?: string; arguments?: Record<string, unknown> }>;
      reasoning?: string;
    };

    const toolCalls: PlannedToolCall[] = [];
    for (const raw of parsed.toolCalls ?? []) {
      const name = String(raw.name ?? "").trim();
      if (!isCopilotToolName(name)) continue;
      toolCalls.push({
        name,
        arguments: (raw.arguments ?? {}) as Record<string, unknown>,
      });
      if (toolCalls.length >= maxTools) break;
    }

    return {
      toolCalls,
      reasoning: parsed.reasoning,
    };
  } catch {
    return { toolCalls: [] };
  }
}
