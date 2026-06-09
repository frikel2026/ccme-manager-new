import type { ToolExecutionContext, ToolExecutionResult } from "./types";

export type ListClientObligationsArgs = {
  clientId: string | number;
  limit?: number;
  includeCompleted?: boolean;
};

const OBLIGATION_SELECT =
  "id, obligation_code, title, due_date, status, priority, subcategory_code, assigned_to";

export async function listClientObligations(
  ctx: ToolExecutionContext,
  args: ListClientObligationsArgs
): Promise<ToolExecutionResult> {
  const clientId = args.clientId;
  if (clientId == null || String(clientId).trim() === "") {
    return { ok: false, summary: "clientId requis.", error: "missing_client_id" };
  }

  const limit = Math.min(25, Math.max(1, Number(args.limit) || 12));

  let query = ctx.admin
    .from("obligations")
    .select(OBLIGATION_SELECT)
    .eq("client_id", clientId)
    .order("due_date", { ascending: true })
    .limit(limit);

  if (!args.includeCompleted) {
    query = query.not("status", "in", '("termine","paye","archive","annule")');
  }

  const { data, error } = await query;

  if (error) {
    const fallback = await ctx.admin
      .from("client_obligations")
      .select("id, obligation_code, title, due_date, status, priority")
      .eq("client_id", clientId)
      .order("due_date", { ascending: true })
      .limit(limit);

    if (fallback.error) {
      return {
        ok: false,
        summary: "Impossible de charger les obligations du client.",
        error: fallback.error.message,
      };
    }

    const rows = (fallback.data ?? []).map((row) => mapObligationRow(row as Record<string, unknown>));
    return {
      ok: true,
      summary: `${rows.length} obligation(s) pour le client ${clientId}.`,
      data: { clientId, obligations: rows },
    };
  }

  const rows = (data ?? []).map((row) => mapObligationRow(row as Record<string, unknown>));

  return {
    ok: true,
    summary: `${rows.length} obligation(s) pour le client ${clientId}.`,
    data: { clientId, obligations: rows },
  };
}

function mapObligationRow(row: Record<string, unknown>) {
  const dueDate = String(row.due_date ?? "");
  const today = new Date().toISOString().slice(0, 10);
  const status = String(row.status ?? "");
  const isLate =
    dueDate &&
    dueDate < today &&
    !["termine", "paye", "archive", "annule"].includes(status);

  return {
    id: row.id,
    code: row.obligation_code ?? null,
    title: row.title ?? row.obligation_code ?? "Obligation",
    dueDate: dueDate || null,
    status,
    priority: row.priority ?? null,
    subcategory: row.subcategory_code ?? null,
    isLate,
  };
}
