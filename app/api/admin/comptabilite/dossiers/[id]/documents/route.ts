/**
 * GET   /api/admin/comptabilite/dossiers/[id]/documents
 * POST  /api/admin/comptabilite/dossiers/[id]/documents
 * PATCH /api/admin/comptabilite/dossiers/[id]/documents
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

export const GET = withApiHandler(async (request, { params }) => {
  const id = params?.id;
  if (!id) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiOk({ data: [] });

  const period = new URL(request.url).searchParams.get("period");

  let q = ctx.admin
    .from("accounting_document_requests")
    .select("*")
    .eq("dossier_id", id)
    .order("created_at");

  if (period) q = q.eq("period", period);

  const { data, error } = await q;
  if (error) return apiError(error.message, 500);
  return apiOk({ data: data ?? [] });
});

export const POST = withApiHandler(async (request, { params }) => {
  const id = params?.id;
  if (!id) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const parsed = await parseJsonBody<{
    period?: string;
    document_type?: string;
    document_label?: string;
    is_required?: boolean;
    due_date?: string;
    notes?: string;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.document_type || !body.document_label) {
    return apiError("document_type et document_label requis", 400);
  }

  const { data, error } = await ctx.admin
    .from("accounting_document_requests")
    .insert({
      dossier_id: id,
      period: body.period ?? null,
      document_type: body.document_type,
      document_label: body.document_label,
      is_required: body.is_required ?? true,
      due_date: body.due_date ?? null,
      notes: body.notes ?? null,
    })
    .select("id")
    .single();

  if (error) return apiError(error.message, 500);
  return apiOk({ id: data?.id });
});

export const PATCH = withApiHandler(async (request, { params }) => {
  const dossierId = params?.id;
  if (!dossierId) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const parsed = await parseJsonBody<{
    document_id?: string;
    status?: string;
    received_at?: string | null;
    uploaded_file_path?: string | null;
    notes?: string;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.document_id) return apiError("document_id requis", 400);

  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (body.status) update.status = body.status;
  if ("received_at" in body) update.received_at = body.received_at;
  if ("uploaded_file_path" in body) update.uploaded_file_path = body.uploaded_file_path;
  if ("notes" in body) update.notes = body.notes;

  const { error } = await ctx.admin
    .from("accounting_document_requests")
    .update(update)
    .eq("id", body.document_id)
    .eq("dossier_id", dossierId);

  if (error) return apiError(error.message, 500);
  return apiOk({});
});
