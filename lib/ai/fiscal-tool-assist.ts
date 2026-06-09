import { FISCAL_TOOL_LABELS, type FiscalToolId } from "@/lib/fiscal/calculators";
import { runAppAssistant } from "./app-assistant";
import type { AiProviderId } from "./types";

export async function assistFiscalCalculation(input: {
  tool: FiscalToolId;
  params: Record<string, unknown>;
  result: unknown;
  question?: string;
  provider?: AiProviderId | string | null;
}) {
  const label = FISCAL_TOOL_LABELS[input.tool];
  const question =
    input.question?.trim() ||
    `Explique ce calcul ${label}, les hypothèses CGI 2026 retenues, les points de vigilance et ce que le collaborateur doit vérifier avant déclaration.`;

  return runAppAssistant({
    context: "fiscal_tools",
    question,
    payload: {
      tool: input.tool,
      label,
      params: input.params,
      result: input.result,
    },
    provider: input.provider,
    maxTokens: 1400,
  });
}
