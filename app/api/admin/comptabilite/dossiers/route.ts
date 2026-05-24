/**
 * GET /api/admin/comptabilite/dossiers
 * Liste des dossiers comptables actifs.
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiOk({ data: [] });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") ?? "active";

  const { data, error } = await ctx.admin
    .from("accounting_dossiers")
    .select(
      "id, dossier_ref, company_name, status, vat_regime, payroll, accounting_period, created_at"
    )
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return apiError(error.message, 500);
  return apiOk({ data: data ?? [] });
});
