import PizZip from "pizzip";

export type ExtractTextInput = {
  text?: string;
  buffer?: Buffer;
  mimeType?: string | null;
  fileName?: string | null;
};

export type ExtractTextResult = {
  text: string;
  mimeType: string;
  pageCount?: number;
};

function resolveMimeType(input: ExtractTextInput): string {
  if (input.mimeType?.trim()) return input.mimeType.trim().toLowerCase();
  const name = (input.fileName ?? "").toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".docx"))
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (name.endsWith(".txt")) return "text/plain";
  if (name.endsWith(".md")) return "text/markdown";
  return "text/plain";
}

function stripXmlText(xml: string): string {
  return xml
    .replace(/<w:tab[^/]*\/>/g, "\t")
    .replace(/<w:br[^/]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractFromPdf(buffer: Buffer): Promise<ExtractTextResult> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return {
      text: result.text.trim(),
      mimeType: "application/pdf",
      pageCount: result.total ?? result.pages?.length,
    };
  } finally {
    await parser.destroy();
  }
}

function extractFromDocx(buffer: Buffer): ExtractTextResult {
  const zip = new PizZip(buffer);
  const parts = ["word/document.xml", "word/header1.xml", "word/footer1.xml"];
  const texts = parts
    .map((path) => zip.file(path)?.asText())
    .filter((xml): xml is string => Boolean(xml))
    .map(stripXmlText);
  return {
    text: texts.join("\n\n").trim(),
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
}

/** Extrait le texte brut depuis une chaîne, un PDF ou un DOCX. */
export async function extractText(input: ExtractTextInput): Promise<ExtractTextResult> {
  if (input.text?.trim()) {
    return { text: input.text.trim(), mimeType: "text/plain" };
  }

  if (!input.buffer?.length) {
    throw new Error("Aucun contenu à ingérer (texte ou fichier requis).");
  }

  const mime = resolveMimeType(input);

  if (mime === "application/pdf") {
    return extractFromPdf(input.buffer);
  }

  if (
    mime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    (input.fileName ?? "").toLowerCase().endsWith(".docx")
  ) {
    return extractFromDocx(input.buffer);
  }

  if (mime.startsWith("text/") || mime === "application/json") {
    return { text: input.buffer.toString("utf8").trim(), mimeType: mime };
  }

  throw new Error(`Type de fichier non supporté pour l'ingestion : ${mime}`);
}
