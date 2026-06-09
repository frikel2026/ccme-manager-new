import { resolveClientDisplayName } from "@/lib/clients/display-name";
import type { ToolExecutionContext, ToolExecutionResult } from "./types";

export type GetClientArgs = {
  clientId: string | number;
};

const CLIENT_DETAIL_SELECT =
  "id, raison_sociale, denomination, nom, name, client_name, trade_name, ice, rc_number, if_number, cnss_number, patente, city, address, statut, status, legal_form_code, regime_fiscal, forme_juridique, created_at";

export async function getClient(
  ctx: ToolExecutionContext,
  args: GetClientArgs
): Promise<ToolExecutionResult> {
  const clientId = args.clientId;
  if (clientId == null || String(clientId).trim() === "") {
    return { ok: false, summary: "clientId requis.", error: "missing_client_id" };
  }

  const { data, error } = await ctx.admin
    .from("clients")
    .select(CLIENT_DETAIL_SELECT)
    .eq("organization_id", ctx.organizationId)
    .eq("id", clientId)
    .maybeSingle();

  if (error) {
    const fallback = await ctx.admin
      .from("clients")
      .select("id, raison_sociale, name, ice, statut, city")
      .eq("organization_id", ctx.organizationId)
      .eq("id", clientId)
      .maybeSingle();

    if (fallback.error || !fallback.data) {
      return {
        ok: false,
        summary: `Client ${clientId} introuvable.`,
        error: fallback.error?.message ?? "not_found",
      };
    }

    const row = fallback.data as Record<string, unknown>;
    return {
      ok: true,
      summary: `Fiche client : ${resolveClientDisplayName(row)}.`,
      data: {
        id: row.id,
        label: resolveClientDisplayName(row),
        ice: row.ice ?? null,
        city: row.city ?? null,
        statut: row.statut ?? null,
      },
    };
  }

  if (!data) {
    return {
      ok: false,
      summary: `Client ${clientId} introuvable.`,
      error: "not_found",
    };
  }

  const row = data as Record<string, unknown>;
  const label = resolveClientDisplayName(row);

  return {
    ok: true,
    summary: `Fiche client : ${label}.`,
    data: {
      id: row.id,
      label,
      ice: row.ice ?? null,
      rcNumber: row.rc_number ?? null,
      ifNumber: row.if_number ?? null,
      cnssNumber: row.cnss_number ?? null,
      patente: row.patente ?? null,
      city: row.city ?? null,
      legalForm: row.legal_form_code ?? row.forme_juridique ?? null,
      taxRegime: row.regime_fiscal ?? null,
      statut: row.statut ?? row.status ?? null,
      createdAt: row.created_at ?? null,
    },
  };
}
