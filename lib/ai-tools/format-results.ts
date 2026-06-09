import type { ExecutedToolResult } from "./types";

/** Bloc texte injecté dans le prompt final (données applicatives). */
export function formatToolResultsForPrompt(results: ExecutedToolResult[]): string {
  if (!results.length) return "";

  const blocks = results.map((entry) => {
    const payload = entry.result.ok
      ? JSON.stringify(entry.result.data ?? {}, null, 2)
      : JSON.stringify({ error: entry.result.error ?? entry.result.summary }, null, 2);

    return [
      `<<<APP_DATA tool="${entry.name}">>>`,
      `Résumé : ${entry.result.summary}`,
      payload,
      `<<<END_APP_DATA>>>`,
    ].join("\n");
  });

  return blocks.join("\n\n");
}

export function summarizeToolWarnings(results: ExecutedToolResult[]): string[] {
  const warnings: string[] = [];
  if (results.length) {
    warnings.push(`tools_used:${results.map((r) => r.name).join(",")}`);
  }
  for (const r of results) {
    if (!r.result.ok) {
      warnings.push(`tool_failed:${r.name}`);
    }
  }
  return warnings;
}
