import { completeChat, isAnyAiProviderConfigured } from "./complete";
import { getProviderConfig, parseAiProviderId } from "./providers/config";
import type { AiProviderId } from "./types";

export type DraftLegalDocumentInput = {
  documentType: string;
  documentTitle?: string;
  situation: string;
  legalForm?: string;
  variables?: Record<string, string>;
  layoutMode?: "FORM_PRESERVE" | "NARRATIVE" | "MIXED";
  existingTemplateVariables?: string[];
  provider?: AiProviderId | string | null;
};

export type DraftLegalDocumentResult = {
  ok: boolean;
  draft: string | null;
  model: string | null;
  provider: AiProviderId | null;
  error: string | null;
};

export async function draftLegalDocumentWithAi(
  input: DraftLegalDocumentInput
): Promise<DraftLegalDocumentResult> {
  if (!isAnyAiProviderConfigured()) {
    return {
      ok: false,
      draft: null,
      model: null,
      provider: null,
      error: "Aucun fournisseur IA configuré — voir docs/AI_PROVIDERS.md",
    };
  }

  const varsBlock = Object.entries(input.variables ?? {})
    .filter(([, v]) => v?.trim())
    .map(([k, v]) => `- ${k}: ${v}`)
    .join("\n");

  const templateVars =
    input.existingTemplateVariables?.length
      ? `\nVariables du modèle DOCX : ${input.existingTemplateVariables.join(", ")}`
      : "";

  const layoutHint =
    input.layoutMode === "FORM_PRESERVE"
      ? "Document administratif : ne décris pas une refonte du formulaire ; liste uniquement les champs {{variable}} à remplir."
      : "Acte ou courrier : structure classique avec variables {{…}}.";

  try {
    const providerId = input.provider ? parseAiProviderId(String(input.provider)) : null;
    const result = await completeChat({
      provider: providerId ?? undefined,
      messages: [
        {
          role: "system",
          content: `Tu rédiges des brouillons juridiques pour CCME (Maroc). ${layoutHint} Utilise {{snake_case}} pour toute donnée client. Ne invente pas d'identifiants réels.`,
        },
        {
          role: "user",
          content: [
            `Type : ${input.documentType}`,
            input.documentTitle ? `Titre : ${input.documentTitle}` : "",
            `Forme : ${input.legalForm ?? "SARL_AU"}`,
            "",
            "Situation :",
            input.situation,
            varsBlock ? `\nDonnées connues :\n${varsBlock}` : "",
            templateVars,
            "",
            "Produis le texte complet du brouillon (Markdown), prêt à être copié dans un modèle Word.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
      temperature: 0.45,
      maxTokens: 3000,
    });

    return {
      ok: true,
      draft: result.text,
      model: result.model,
      provider: result.provider,
      error: null,
    };
  } catch (e) {
    const pid = input.provider ? parseAiProviderId(String(input.provider)) : null;
    return {
      ok: false,
      draft: null,
      model: pid ? getProviderConfig(pid)?.model ?? null : null,
      provider: pid,
      error: e instanceof Error ? e.message : "Erreur IA",
    };
  }
}

/** @deprecated */
export const draftLegalDocumentWithOpenAi = draftLegalDocumentWithAi;
