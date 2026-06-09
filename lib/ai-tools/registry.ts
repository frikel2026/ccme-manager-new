import { getClient } from "./get-client";
import { listClientDossiers } from "./list-client-dossiers";
import { listClientObligations } from "./list-client-obligations";
import { searchClients } from "./search-clients";
import type {
  CopilotToolDefinition,
  CopilotToolName,
  ExecutedToolResult,
  PlannedToolCall,
  ToolExecutionContext,
  ToolExecutionResult,
} from "./types";

export const COPILOT_READ_TOOLS: CopilotToolDefinition[] = [
  {
    name: "search_clients",
    description:
      "Recherche des clients du cabinet par raison sociale, nom ou ICE. Lecture seule.",
    readOnly: true,
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Texte de recherche (min. 2 caractères)" },
        limit: { type: "number", description: "Nombre max de résultats (défaut 8)" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_client",
    description: "Fiche synthétique d'un client (identité, ICE, régime, statut). Lecture seule.",
    readOnly: true,
    parameters: {
      type: "object",
      properties: {
        clientId: { type: "string", description: "Identifiant client (bigint ou uuid)" },
      },
      required: ["clientId"],
    },
  },
  {
    name: "list_client_obligations",
    description:
      "Obligations et échéances d'un client (TVA, CNSS, formalités…). Lecture seule.",
    readOnly: true,
    parameters: {
      type: "object",
      properties: {
        clientId: { type: "string", description: "Identifiant client" },
        limit: { type: "number", description: "Nombre max (défaut 12)" },
        includeCompleted: {
          type: "boolean",
          description: "Inclure les obligations terminées",
        },
      },
      required: ["clientId"],
    },
  },
  {
    name: "list_client_dossiers",
    description: "Dossiers / missions ouvertes d'un client. Lecture seule.",
    readOnly: true,
    parameters: {
      type: "object",
      properties: {
        clientId: { type: "string", description: "Identifiant client" },
        limit: { type: "number", description: "Nombre max (défaut 10)" },
        status: { type: "string", description: "Filtrer par statut dossier" },
      },
      required: ["clientId"],
    },
  },
];

const TOOL_NAMES = new Set<CopilotToolName>(COPILOT_READ_TOOLS.map((t) => t.name));

export function isCopilotToolName(name: string): name is CopilotToolName {
  return TOOL_NAMES.has(name as CopilotToolName);
}

export function listCopilotToolDefinitions(): CopilotToolDefinition[] {
  return COPILOT_READ_TOOLS;
}

export function buildToolCatalogForPrompt(): string {
  return COPILOT_READ_TOOLS.map((tool) => {
    const params = Object.entries(tool.parameters.properties)
      .map(([key, schema]) => `${key}: ${schema.description}`)
      .join("; ");
    return `- ${tool.name}: ${tool.description} Paramètres: ${params}`;
  }).join("\n");
}

export function validateToolCall(call: PlannedToolCall): string | null {
  if (!isCopilotToolName(call.name)) {
    return `Outil inconnu : ${call.name}`;
  }

  const def = COPILOT_READ_TOOLS.find((t) => t.name === call.name);
  if (!def) return `Outil inconnu : ${call.name}`;

  for (const required of def.parameters.required ?? []) {
    const value = call.arguments[required];
    if (value == null || String(value).trim() === "") {
      return `Paramètre requis manquant : ${required} (${call.name})`;
    }
  }

  return null;
}

async function dispatchTool(
  name: CopilotToolName,
  args: Record<string, unknown>,
  ctx: ToolExecutionContext
): Promise<ToolExecutionResult> {
  switch (name) {
    case "search_clients":
      return searchClients(ctx, {
        query: String(args.query ?? ""),
        limit: args.limit as number | undefined,
      });
    case "get_client":
      return getClient(ctx, { clientId: args.clientId as string | number });
    case "list_client_obligations":
      return listClientObligations(ctx, {
        clientId: args.clientId as string | number,
        limit: args.limit as number | undefined,
        includeCompleted: Boolean(args.includeCompleted),
      });
    case "list_client_dossiers":
      return listClientDossiers(ctx, {
        clientId: args.clientId as string | number,
        limit: args.limit as number | undefined,
        status: args.status as string | undefined,
      });
    default:
      return { ok: false, summary: "Outil non implémenté.", error: "not_implemented" };
  }
}

export async function executeCopilotTool(
  call: PlannedToolCall,
  ctx: ToolExecutionContext
): Promise<ExecutedToolResult> {
  const validationError = validateToolCall(call);
  if (validationError) {
    return {
      name: isCopilotToolName(call.name) ? call.name : "search_clients",
      arguments: call.arguments,
      result: { ok: false, summary: validationError, error: "invalid_arguments" },
    };
  }

  const result = await dispatchTool(call.name, call.arguments, ctx);
  return {
    name: call.name,
    arguments: call.arguments,
    result,
  };
}

export async function executeCopilotTools(
  calls: PlannedToolCall[],
  ctx: ToolExecutionContext,
  maxTools = 4
): Promise<ExecutedToolResult[]> {
  const slice = calls.slice(0, maxTools);
  const results: ExecutedToolResult[] = [];
  for (const call of slice) {
    results.push(await executeCopilotTool(call, ctx));
  }
  return results;
}
