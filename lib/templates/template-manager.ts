/**
 * TemplateManager — fusion de variables dans les modèles documentaires.
 */

import { generateDocxFromTemplate } from "@/lib/templates/generate-docx";
import { decodeSupabaseBytea } from "@/lib/templates/decode-bytea";

export const MAX_TEMPLATE_BYTES = 5 * 1024 * 1024;

export type VariableDefinition = {
  key: string;
  label?: string;
  is_required?: boolean;
};

export type MergeResult = {
  output: Uint8Array;
  replacedKeys: string[];
  warnings: string[];
};

export class TemplateManager {
  validateFileSize(byteLength: number): void {
    if (byteLength > MAX_TEMPLATE_BYTES) {
      throw new Error(
        `Fichier trop volumineux : ${byteLength} octets (max ${MAX_TEMPLATE_BYTES})`
      );
    }
  }

  validateVariables(
    definitions: VariableDefinition[],
    variables: Record<string, string>
  ): { valid: boolean; missing: string[] } {
    const missing = definitions
      .filter((d) => d.is_required)
      .map((d) => d.key)
      .filter((key) => !variables[key]?.trim());

    return { valid: missing.length === 0, missing };
  }

  mergePlaceholders(content: string, variables: Record<string, string>): MergeResult {
    const replacedKeys: string[] = [];
    const warnings: string[] = [];
    let output = content;

    for (const [key, value] of Object.entries(variables)) {
      const patterns = [`{{${key}}}`, `{${key}}`];
      for (const pattern of patterns) {
        if (output.includes(pattern)) {
          output = output.split(pattern).join(value ?? "");
          replacedKeys.push(key);
        }
      }
    }

    const leftover = output.match(/\{\{[a-z0-9_]+\}\}/gi);
    if (leftover?.length) {
      warnings.push(`Placeholders non remplacés : ${[...new Set(leftover)].join(", ")}`);
    }

    return { output: new TextEncoder().encode(output), replacedKeys, warnings };
  }

  async generate(
    templateBuffer: ArrayBuffer | Uint8Array | Buffer | string,
    variables: Record<string, string>
  ): Promise<MergeResult> {
    const { buffer, warnings, usedOriginalTemplate } = generateDocxFromTemplate(
      templateBuffer,
      variables,
      "template"
    );

    return {
      output: new Uint8Array(buffer),
      replacedKeys: usedOriginalTemplate ? [] : Object.keys(variables),
      warnings,
    };
  }

  /** Décode bytea Supabase avant génération (usage API). */
  decodeTemplateBinary(value: unknown): Buffer {
    return decodeSupabaseBytea(value, "template");
  }

  buildOutputFileName(baseName: string, suffix = "genere"): string {
    const stem = baseName.replace(/\.[^.]+$/, "").replace(/\s+/g, "_");
    const ext = baseName.includes(".") ? baseName.split(".").pop() : "docx";
    return `${stem}_${suffix}.${ext}`;
  }
}

export default TemplateManager;
