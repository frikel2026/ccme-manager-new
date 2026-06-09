import type { ToolExecutionContext, ToolExecutionResult } from "./types";

export type ListClientDossiersArgs = {
  clientId: string | number;
  limit?: number;
  status?: string;
};

const DOSSIER_SELECT =
  "id, reference, title, dossier_type, operation_type, status, priority, due_date, progress_percent, assigned_to, opened_at";

export async function listClientDossiers(
  ctx: ToolExecutionContext,
  args: ListClientDossiersArgs
): Promise<ToolExecutionResult> {
  const clientId = args.clientId;
  if (clientId == null || String(clientId).trim() === "") {
    return { ok: false, summary: "clientId requis.", error: "missing_client_id" };
  }

  const limit = Math.min(20, Math.max(1, Number(args.limit) || 10));

  let query = ctx.admin
    .from("dossiers")
    .select(DOSSIER_SELECT)
    .eq("organization_id", ctx.organizationId)
    .eq("client_id", clientId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(limit);

  if (args.status?.trim()) {
    query = query.eq("status", args.status.trim());
  } else {
    query = query.not("status", "in", '("closed","archived")');
  }

  const { data, error } = await query;

  if (error) {
    const fallback = await ctx.admin
      .from("dossiers")
      .select("id, reference, title, status, due_date")
      .eq("client_id", clientId)
      .limit(limit);

    if (fallback.error) {
      return {
        ok: false,
        summary: "Impossible de charger les dossiers du client.",
        error: fallback.error.message,
      };
    }

    const rows = (fallback.data ?? []).map((row) => mapDossierRow(row as Record<string, unknown>));
    return {
      ok: true,
      summary: `${rows.length} dossier(s) pour le client ${clientId}.`,
      data: { clientId, dossiers: rows },
    };
  }

  const rows = (data ?? []).map((row) => mapDossierRow(row as Record<string, unknown>));

  return {
    ok: true,
    summary: `${rows.length} dossier(s) pour le client ${clientId}.`,
    data: { clientId, dossiers: rows },
  };
}

function mapDossierRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    reference: row.reference ?? null,
    title: row.title ?? "Dossier",
    type: row.dossier_type ?? row.operation_type ?? null,
    status: row.status ?? null,
    priority: row.priority ?? null,
    dueDate: row.due_date ?? null,
    progressPercent: row.progress_percent ?? null,
    openedAt: row.opened_at ?? null,
  };
}
