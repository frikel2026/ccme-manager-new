import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import {
  assertDocxZipBuffer,
  decodeSupabaseBytea,
  isDocxZipBuffer,
} from "@/lib/templates/decode-bytea";
import { MAX_TEMPLATE_BYTES } from "@/lib/templates/template-manager";

export type GenerateDocxResult = {
  buffer: Buffer;
  warnings: string[];
  usedOriginalTemplate: boolean;
};

function sanitizeVariables(
  variables: Record<string, string>
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(variables).map(([key, value]) => [key, value ?? ""])
  );
}

function formatDocxtemplaterError(error: unknown): string {
  if (error && typeof error === "object" && "properties" in error) {
    const props = (error as { properties?: { errors?: Array<{ message?: string }> } })
      .properties;
    const messages = props?.errors?.map((e) => e.message).filter(Boolean);
    if (messages?.length) {
      return messages.join("; ");
    }
  }
  return error instanceof Error ? error.message : String(error);
}

/**
 * Charge un modèle DOCX binaire, injecte les variables {{cle}}, renvoie un Buffer valide.
 * En cas d'échec de fusion : renvoie le modèle original inchangé (Word peut l'ouvrir).
 */
export function generateDocxFromTemplate(
  templateBinary: unknown,
  variables: Record<string, string>,
  label = "template"
): GenerateDocxResult {
  const input = decodeSupabaseBytea(templateBinary, label);

  if (input.byteLength > MAX_TEMPLATE_BYTES) {
    throw new Error(
      `${label} dépasse la taille maximale (${input.byteLength} octets, max ${MAX_TEMPLATE_BYTES})`
    );
  }

  if (!isDocxZipBuffer(input)) {
    const text = input.toString("utf8");
    const merged = mergePlainTextPlaceholders(text, variables);
    const out = Buffer.from(merged.output);
    return {
      buffer: out,
      warnings: [
        ...merged.warnings,
        "Fichier non-DOCX : fusion texte uniquement (pas un ZIP PK\\x03\\x04).",
      ],
      usedOriginalTemplate: false,
    };
  }

  assertDocxZipBuffer(input, label);

  try {
    const zip = new PizZip(input);
    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true,
      delimiters: { start: "{{", end: "}}" },
    });

    doc.render(sanitizeVariables(variables));

    const output = doc.getZip().generate({
      type: "nodebuffer",
      compression: "DEFLATE",
    }) as Buffer;

    assertDocxZipBuffer(output, "document généré");

    return {
      buffer: output,
      warnings: [],
      usedOriginalTemplate: false,
    };
  } catch (error) {
    assertDocxZipBuffer(input, label);

    return {
      buffer: input,
      warnings: [
        `Fusion des variables échouée : ${formatDocxtemplaterError(error)}. Modèle original téléchargé sans modification.`,
      ],
      usedOriginalTemplate: true,
    };
  }
}

function mergePlainTextPlaceholders(
  content: string,
  variables: Record<string, string>
): { output: string; warnings: string[] } {
  const warnings: string[] = [];
  let output = content;

  for (const [key, value] of Object.entries(variables)) {
    for (const pattern of [`{{${key}}}`, `{${key}}`]) {
      if (output.includes(pattern)) {
        output = output.split(pattern).join(value ?? "");
      }
    }
  }

  const leftover = output.match(/\{\{[a-z0-9_]+\}\}/gi);
  if (leftover?.length) {
    warnings.push(`Placeholders non remplacés : ${[...new Set(leftover)].join(", ")}`);
  }

  return { output, warnings };
}

export function buildDocxContentDisposition(
  fileName: string,
  preview: boolean
): string {
  const safeName = fileName.replace(/[^\w.\- ]+/g, "_") || "document.docx";
  const disposition = preview ? "inline" : "attachment";
  return `${disposition}; filename="${safeName}"`;
}
