import type { TextChunk } from "../types";

const DEFAULT_CHUNK_CHARS = 1200;
const DEFAULT_OVERLAP_CHARS = 150;
const CHARS_PER_TOKEN = 4;

export type ChunkTextOptions = {
  maxChunkChars?: number;
  overlapChars?: number;
};

function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").trim();
}

/** Découpe un texte long en passages pour embedding (paragraphes → phrases). */
export function chunkText(text: string, options?: ChunkTextOptions): TextChunk[] {
  const maxChunkChars = options?.maxChunkChars ?? DEFAULT_CHUNK_CHARS;
  const overlapChars = Math.min(
    options?.overlapChars ?? DEFAULT_OVERLAP_CHARS,
    Math.floor(maxChunkChars / 3)
  );

  const normalized = normalizeWhitespace(text);
  if (!normalized) return [];

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const units: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChunkChars) {
      units.push(paragraph);
      continue;
    }
    const sentences = paragraph.split(/(?<=[.!?;:])\s+/).filter(Boolean);
    let buffer = "";
    for (const sentence of sentences) {
      const next = buffer ? `${buffer} ${sentence}` : sentence;
      if (next.length <= maxChunkChars) {
        buffer = next;
      } else {
        if (buffer) units.push(buffer);
        if (sentence.length <= maxChunkChars) {
          buffer = sentence;
        } else {
          for (let i = 0; i < sentence.length; i += maxChunkChars - overlapChars) {
            units.push(sentence.slice(i, i + maxChunkChars));
          }
          buffer = "";
        }
      }
    }
    if (buffer) units.push(buffer);
  }

  const merged: string[] = [];
  for (const unit of units) {
    const last = merged[merged.length - 1];
    if (last && last.length + 2 + unit.length <= maxChunkChars) {
      merged[merged.length - 1] = `${last}\n\n${unit}`;
    } else {
      merged.push(unit);
    }
  }

  const chunks: TextChunk[] = [];
  let index = 0;
  for (const content of merged) {
    if (!content.trim()) continue;
    const sectionTitle = content.split("\n")[0]?.slice(0, 120) ?? null;
    chunks.push({
      chunkIndex: index,
      content: content.trim(),
      tokenCount: estimateTokens(content),
      sectionTitle,
      pageNumber: null,
    });
    index++;
  }

  return applyOverlap(chunks, overlapChars, maxChunkChars);
}

function applyOverlap(
  chunks: TextChunk[],
  overlapChars: number,
  maxChunkChars: number
): TextChunk[] {
  if (chunks.length <= 1 || overlapChars <= 0) return chunks;

  return chunks.map((chunk, i) => {
    if (i === 0) return chunk;
    const prev = chunks[i - 1].content;
    const tail = prev.slice(-overlapChars);
    const merged = `${tail}\n${chunk.content}`.trim();
    if (merged.length <= maxChunkChars) {
      return {
        ...chunk,
        content: merged,
        tokenCount: estimateTokens(merged),
      };
    }
    return chunk;
  });
}
