import { readFile } from "fs/promises";
import path from "path";
import {
  getPublicTemplateByErpId,
  getPublicTemplateByFileName,
  type PublicTemplateDef,
} from "./public-templates";

const TEMPLATES_DIR = path.join(process.cwd(), "public", "templates");

/** Charge un modèle depuis public/templates/ (serveur uniquement). */
export async function loadPublicTemplateBuffer(
  fileNameOrErpId: string
): Promise<{ buffer: Buffer; meta: PublicTemplateDef }> {
  const meta =
    getPublicTemplateByFileName(fileNameOrErpId) ??
    getPublicTemplateByErpId(fileNameOrErpId);

  if (!meta) {
    throw new Error(`Modèle public inconnu : ${fileNameOrErpId}`);
  }

  const filePath = path.join(TEMPLATES_DIR, meta.fileName);
  const buffer = await readFile(filePath);
  return { buffer, meta };
}

export async function listPublicTemplateFiles(): Promise<PublicTemplateDef[]> {
  return (await import("./public-templates")).PUBLIC_TEMPLATES;
}
