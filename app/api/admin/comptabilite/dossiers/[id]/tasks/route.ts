/**
 * GET   /api/admin/comptabilite/dossiers/[id]/tasks
 * PATCH /api/admin/comptabilite/dossiers/[id]/tasks
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

export const GET = withApiHandler(async (_request, { params }) => {
  const id = params?.id;
  if (!id) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiOk({ data: [] });

  const { data, error } = await ctx.admin
    .from("accounting_tasks")
    .select("*")
    .eq("dossier_id", id)
    .order("created_at");

  if (error) return apiError(error.message, 500);
  return apiOk({ data: data ?? [] });
});

export const PATCH = withApiHandler(async (request, { params }) => {
  const dossierId = params?.id;
  if (!dossierId) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const parsed = await parseJsonBody<{
    task_id?: string;
    status?: string;
    priority?: string;
    notes?: string;
    completed_at?: string | null;
    assigned_to?: string | null;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.task_id) return apiError("task_id requis", 400);

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status) {
    update.status = body.status;
    if (body.status === "done" && !body.completed_at) {
      update.completed_at = new Date().toISOString();
    }
  }
  if ("completed_at" in body) update.completed_at = body.completed_at;
  if (body.priority) update.priority = body.priority;
  if ("notes" in body) update.notes = body.notes;
  if ("assigned_to" in body) update.assigned_to = body.assigned_to;

  const { error } = await ctx.admin
    .from("accounting_tasks")
    .update(update)
    .eq("id", body.task_id)
    .eq("dossier_id", dossierId);

  if (error) return apiError(error.message, 500);
  return apiOk({});
});
