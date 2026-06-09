import { resolveClientDisplayName } from "@/lib/clients/display-name";
import { CLIENT_LIST_SELECT } from "@/lib/clients/load";
import type { ToolExecutionContext, ToolExecutionResult } from "./types";

export type SearchClientsArgs = {
  query: string;
  limit?: number;
};

export async function searchClients(
  ctx: ToolExecutionContext,
  args: SearchClientsArgs
): Promise<ToolExecutionResult> {
  const query = String(args.query ?? "").trim();
  if (query.length < 2) {
    return { ok: false, summary: "Requête trop courte.", error: "query_too_short" };
  }

  const limit = Math.min(15, Math.max(1, Number(args.limit) || 8));
  const pattern = `%${query.replace(/[%_]/g, "")}%`;

  const { data, error } = await ctx.admin
    .from("clients")
    .select(CLIENT_LIST_SELECT)
    .eq("organization_id", ctx.organizationId)
    .or(
      [
        `raison_sociale.ilike.${pattern}`,
        `name.ilike.${pattern}`,
        `denomination.ilike.${pattern}`,
        `ice.ilike.${pattern}`,
      ].join(",")
    )
    .order("raison_sociale", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (error) {
    const fallback = await ctx.admin
      .from("clients")
      .select("id, raison_sociale, name, ice, statut")
      .eq("organization_id", ctx.organizationId)
      .or(`raison_sociale.ilike.${pattern},name.ilike.${pattern}`)
      .limit(limit);

    if (fallback.error) {
      return {
        ok: false,
        summary: "Recherche clients impossible.",
        error: fallback.error.message,
      };
    }

    const rows = (fallback.data ?? []).map((row) => ({
      id: row.id,
      label: resolveClientDisplayName(row as Record<string, unknown>),
      ice: (row as { ice?: string }).ice ?? null,
      statut: (row as { statut?: string }).statut ?? null,
    }));

    return {
      ok: true,
      summary: `${rows.length} client(s) trouvé(s) pour « ${query} ».`,
      data: { clients: rows, query },
    };
  }

  const rows = (data ?? []).map((row) => ({
    id: row.id,
    label: resolveClientDisplayName(row as Record<string, unknown>),
    ice: (row as { ice?: string | null }).ice ?? null,
    statut:
      (row as { statut?: string | null }).statut ??
      (row as { status?: string | null }).status ??
      null,
  }));

  return {
    ok: true,
    summary: `${rows.length} client(s) trouvé(s) pour « ${query} ».`,
    data: { clients: rows, query },
  };
}
