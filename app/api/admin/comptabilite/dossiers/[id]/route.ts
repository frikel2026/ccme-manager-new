/**
 * GET  /api/admin/comptabilite/dossiers/[id]
 * PATCH /api/admin/comptabilite/dossiers/[id]
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

type Params = { params?: Record<string, string> };

export const GET = withApiHandler(async (_request, { params }) => {
  const id = params?.id;
  if (!id) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const [dosRes, docsRes, tasksRes, monthlyRes, reportsRes] = await Promise.all([
    ctx.admin.from("accounting_dossiers").select("*").eq("id", id).single(),
    ctx.admin
      .from("accounting_document_requests")
      .select("*")
      .eq("dossier_id", id)
      .order("created_at"),
    ctx.admin.from("accounting_tasks").select("*").eq("dossier_id", id).order("created_at"),
    ctx.admin
      .from("accounting_monthly_status")
      .select("*")
      .eq("dossier_id", id)
      .order("period", { ascending: false }),
    ctx.admin
      .from("accounting_reports")
      .select("*")
      .eq("dossier_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (dosRes.error || !dosRes.data) {
    return apiError("Dossier introuvable", 404);
  }

  return apiOk({
    dossier: dosRes.data,
    documents: docsRes.data ?? [],
    tasks: tasksRes.data ?? [],
    monthlyStatus: monthlyRes.data ?? [],
    reports: reportsRes.data ?? [],
  });
});

export const PATCH = withApiHandler(async (request, { params }) => {
  const id = params?.id;
  if (!id) return apiError("ID dossier requis", 400);

  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const parsed = await parseJsonBody<Record<string, unknown>>(request);
  if ("error" in parsed) return parsed.error;
  const body = parsed.data;

  const allowed = ["status", "assigned_to", "vat_regime", "payroll", "accounting_period"];
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const key of allowed) {
    if (key in body) update[key] = body[key];
  }

  const { error } = await ctx.admin.from("accounting_dossiers").update(update).eq("id", id);
  if (error) return apiError(error.message, 500);
  return apiOk({});
});
