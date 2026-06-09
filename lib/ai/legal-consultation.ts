import { completeChat, isAnyAiProviderConfigured, parseAiProviderId } from "./complete";
import type { AiProviderId } from "./types";
import type { ConsultationRecommendInput } from "@/lib/legal-engine/consultation/recommend";
import { recommendConsultation } from "@/lib/legal-engine/consultation/recommend";

const SYSTEM_PROMPT = `Tu es l'assistant juridique du cabinet d'expertise comptable CCME (Maroc).
Tu rédiges des notes de consultation et des brouillons de courriers pour des experts-comptables et juristes.

Règles strictes :
- Droit marocain (sociétés, fiscalité, CNSS, greffe, loi 69-21 sur les délais de paiement).
- Ne jamais inventer d'ICE, IF, RC, montants ou dates : utilise {{nom_variable}} si une donnée manque.
- Les documents à produire sont imposés par le moteur CCME : ne les remplace pas par d'autres.
- Ton professionnel, structuré, en français.
- Ce n'est pas un avis juridique définitif : rappeler la validation par le professionnel.
- Pour les formulaires administratifs : indiquer de ne modifier que les champs variables, pas la mise en page.`;

export type ConsultationAiEnhancement = {
  aiEnabled: boolean;
  aiBrief: string | null;
  aiCourrierDraft: string | null;
  aiError: string | null;
  model: string | null;
  provider: AiProviderId | null;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
};

function packsSummary(
  packs: ReturnType<typeof recommendConsultation>["packs"]
): string {
  return packs
    .map((p) => {
      const docs = [
        ...p.pack.required,
        ...p.pack.conditional,
        ...p.pack.optional,
      ]
        .map((d) => `- ${d.title} (${d.applicability})`)
        .join("\n");
      return `### ${p.operationLabel} (${p.operationCode})\n${docs || "- (voir banque documentaire)"}`;
    })
    .join("\n\n");
}

export async function enhanceConsultationWithAi(input: {
  recommendInput: ConsultationRecommendInput;
  ruleResult: ReturnType<typeof recommendConsultation>;
  includeCourrierDraft?: boolean;
  provider?: AiProviderId | string | null;
}): Promise<ConsultationAiEnhancement> {
  const providerId = input.provider
    ? parseAiProviderId(String(input.provider))
    : null;

  if (!isAnyAiProviderConfigured()) {
    return {
      aiEnabled: false,
      aiBrief: null,
      aiCourrierDraft: null,
      aiError: null,
      model: null,
      provider: null,
    };
  }

  const { ruleResult } = input;
  const userPrompt = [
    "## Situation client",
    input.recommendInput.situation,
    "",
    `## Forme juridique : ${ruleResult.legalForm}`,
    `## Intention détectée : ${ruleResult.intent}`,
    `## Opérations : ${ruleResult.operationCodes.join(", ")}`,
    "",
    "## Documents imposés par le moteur CCME (ne pas changer cette liste)",
    packsSummary(ruleResult.packs),
    "",
    "## Brouillon structuré existant (à enrichir, pas remplacer la logique documentaire)",
    ruleResult.brief,
    "",
    "Rédige une note de consultation complète en Markdown avec :",
    "1. Synthèse des faits",
    "2. Analyse juridique (Maroc)",
    "3. Documents à produire (reprendre la liste CCME)",
    "4. Variables à collecter chez le client",
    "5. Prochaines étapes et délais indicatifs",
    "6. Avertissement validation expert",
    input.includeCourrierDraft
      ? "\nEnsuite, après un séparateur ---COURRIER---, rédige un brouillon de courrier ou réclamation (avec {{variables}})."
      : "",
  ].join("\n");

  try {
    const result = await completeChat({
      provider: providerId ?? undefined,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.4,
      maxTokens: 3500,
    });

    let aiBrief = result.text;
    let aiCourrierDraft: string | null = null;
    const split = result.text.split(/\n---COURRIER---\n/i);
    if (split.length >= 2) {
      aiBrief = split[0].trim();
      aiCourrierDraft = split.slice(1).join("\n---COURRIER---\n").trim();
    }

    return {
      aiEnabled: true,
      aiBrief,
      aiCourrierDraft,
      aiError: null,
      model: result.model,
      provider: result.provider,
      usage: result.usage,
    };
  } catch (e) {
    return {
      aiEnabled: true,
      aiBrief: null,
      aiCourrierDraft: null,
      aiError: e instanceof Error ? e.message : "Erreur IA",
      model: null,
      provider: providerId,
    };
  }
}

/** @deprecated Utilisez enhanceConsultationWithAi */
export const enhanceConsultationWithOpenAi = enhanceConsultationWithAi;

export async function recommendConsultationWithAi(
  input: ConsultationRecommendInput & {
    includeCourrierDraft?: boolean;
    useAi?: boolean;
    provider?: AiProviderId | string | null;
  }
) {
  const ruleResult = recommendConsultation(input);
  const wantAi = input.useAi !== false;

  const ai = wantAi
    ? await enhanceConsultationWithAi({
        recommendInput: input,
        ruleResult,
        includeCourrierDraft: input.includeCourrierDraft ?? true,
        provider: input.provider,
      })
    : {
        aiEnabled: false,
        aiBrief: null,
        aiCourrierDraft: null,
        aiError: null,
        model: null,
        provider: null,
      };

  const providerLabel =
    ai.provider === "chatgpt"
      ? "ChatGPT"
      : ai.provider === "claude"
        ? "Claude"
        : ai.provider === "copilot365"
          ? "Copilot 365"
          : ai.provider === "openai"
            ? "OpenAI"
            : "IA";

  return {
    ...ruleResult,
    brief: ai.aiBrief ?? ruleResult.brief,
    ruleBrief: ruleResult.brief,
    ai,
    disclaimer: ai.aiBrief
      ? `Note enrichie par ${providerLabel} — validation obligatoire par un professionnel avant tout envoi.`
      : ruleResult.disclaimer,
  };
}
