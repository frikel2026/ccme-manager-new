/**
 * POST /api/admin/comptabilite/convert
 * Convertit une demande comptable en dossier actif.
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, parseJsonBody, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

export const POST = withApiHandler(async (request) => {
  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiError("Supabase non configuré", 503);

  const parsed = await parseJsonBody<{
    request_id?: string;
    period?: string;
    assigned_to?: string;
  }>(request);
  if ("error" in parsed) return parsed.error;

  const body = parsed.data;
  if (!body.request_id) return apiError("request_id manquant", 400);

  const { data, error } = await ctx.admin.rpc("convert_accounting_request", {
    p_request_id: body.request_id,
    p_period: body.period ?? null,
    p_assigned_to: body.assigned_to ?? null,
  });

  if (error) {
    return apiError(
      process.env.NODE_ENV === "development" ? error.message : "Conversion échouée",
      500,
      error.code
    );
  }

  return apiOk({ dossierId: data as string });
});
