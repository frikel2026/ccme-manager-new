/**
 * GET   /api/admin/comptabilite/dossiers/[id]/monthly-status
 * POST  /api/admin/comptabilite/dossiers/[id]/monthly-status
 * PATCH /api/admin/comptabilite/dossiers/[id]/monthly-status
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
    .from("accounting_monthly_status")
    .select("*")
    .eq("dossier_id", id)
    .order("period", { ascending: false });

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
    vat_status?: string;
    payroll_status?: string;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.period) return apiError("period requis (YYYY-MM)", 400);

  const { data, error } = await ctx.admin
    .from("accounting_monthly_status")
    .upsert(
      {
        dossier_id: id,
        period: body.period,
        vat_status: body.vat_status ?? "not_applicable",
        payroll_status: body.payroll_status ?? "not_applicable",
      },
      { onConflict: "dossier_id,period" }
    )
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
    period?: string;
    documents_status?: string;
    accounting_status?: string;
    vat_status?: string;
    payroll_status?: string;
    reporting_status?: string;
    notes?: string;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.period) return apiError("period requis", 400);

  const allowedFields = [
    "documents_status",
    "accounting_status",
    "vat_status",
    "payroll_status",
    "reporting_status",
    "notes",
  ];
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const f of allowedFields) {
    if (f in body) update[f] = (body as Record<string, unknown>)[f];
  }

  const { error } = await ctx.admin
    .from("accounting_monthly_status")
    .update(update)
    .eq("dossier_id", dossierId)
    .eq("period", body.period);

  if (error) return apiError(error.message, 500);
  return apiOk({});
});
