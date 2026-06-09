import {
  AiNotConfiguredError,
  completeChat,
  getDefaultAiProvider,
  isAnyAiProviderConfigured,
  parseAiProviderId,
} from "./complete";
import type { AiProviderId } from "./types";

export type AppAssistantContext =
  | "fiscal_tools"
  | "legal_consultation"
  | "billing"
  | "clients"
  | "missions"
  | "obligations"
  | "hr"
  | "general";

const CONTEXT_HINTS: Record<AppAssistantContext, string> = {
  fiscal_tools:
    "Outils de calcul fiscal marocain (TVA, IS, IR, RAS, paie brut/net, taxe professionnelle). Réponds en français, cite le CGI quand utile, rappelle le caractère indicatif.",
  legal_consultation:
    "Cabinet CCME — actes juridiques, attestations, réclamations, dossiers DOCX Maroc.",
  billing: "Facturation cabinet : devis, factures, TVA, RAS, articles honoraires.",
  clients: "Fiche client, régime fiscal, obligations attachées.",
  missions: "Missions, timesheet, génération de livrables.",
  obligations: "Calendrier fiscal CGI, conformité Maroc.",
  hr: "RH, paie, congés, CNSS.",
  general: "ERP CCME Manager — gestion juridique, comptable et fiscale au Maroc.",
};

export type RunAppAssistantInput = {
  context: AppAssistantContext;
  question: string;
  /** Données structurées (résultat calculateur, extrait client…). */
  payload?: Record<string, unknown>;
  provider?: AiProviderId | string | null;
  maxTokens?: number;
};

export type RunAppAssistantResult = {
  configured: boolean;
  provider: AiProviderId | null;
  model: string | null;
  answer: string | null;
  error?: string;
};

export async function runAppAssistant(
  input: RunAppAssistantInput
): Promise<RunAppAssistantResult> {
  if (!isAnyAiProviderConfigured()) {
    return {
      configured: false,
      provider: null,
      model: null,
      answer: null,
      error: "IA non configurée — définissez OPENAI_API_KEY ou CHATGPT_API_KEY dans .env.local",
    };
  }

  const providerId = input.provider
    ? parseAiProviderId(String(input.provider))
    : getDefaultAiProvider();

  const payloadBlock = input.payload
    ? `\n\n## Données applicatives (JSON)\n\`\`\`json\n${JSON.stringify(input.payload, null, 2)}\n\`\`\``
    : "";

  try {
    const result = await completeChat({
      provider: providerId ?? undefined,
      maxTokens: input.maxTokens ?? 1200,
      temperature: 0.35,
      messages: [
        {
          role: "system",
          content: `Tu es l'assistant IA intégré à CCME Manager (cabinet marocain).
Contexte : ${CONTEXT_HINTS[input.context]}
Règles : français professionnel ; pas de conseil illégal ; préciser les limites des simulations ; proposer les prochaines étapes concrètes dans l'application.`,
        },
        {
          role: "user",
          content: `${input.question.trim()}${payloadBlock}`,
        },
      ],
    });

    return {
      configured: true,
      provider: result.provider,
      model: result.model,
      answer: result.text.trim(),
    };
  } catch (e) {
    const msg =
      e instanceof AiNotConfiguredError
        ? e.message
        : e instanceof Error
          ? e.message
          : "Erreur IA";
    return {
      configured: true,
      provider: providerId,
      model: null,
      answer: null,
      error: msg,
    };
  }
}
