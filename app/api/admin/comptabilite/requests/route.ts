/**
 * GET /api/admin/comptabilite/requests
 * Liste des demandes comptables.
 */

import { requireComptabiliteApi } from "@/lib/api/comptabilite";
import { apiError, apiOk, withApiHandler } from "@/lib/api/response";

export const runtime = "nodejs";

export const GET = withApiHandler(async (request) => {
  const ctx = await requireComptabiliteApi();
  if ("error" in ctx) return ctx.error;
  if (ctx.unconfigured) return apiOk({ data: [], warning: "Supabase non configuré" });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const limit = Math.min(parseInt(searchParams.get("limit") ?? "100", 10), 500);

  let q = ctx.admin
    .from("accounting_requests")
    .select(
      "id, company_name, contact_email, contact_name, city, status, vat_regime, payroll, requested_services, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  if (status) q = q.eq("status", status);

  const { data, error } = await q;
  if (error) return apiError(error.message, 500, error.code);
  return apiOk({ data: data ?? [] });
});
