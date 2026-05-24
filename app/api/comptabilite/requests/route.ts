/**
 * POST /api/comptabilite/requests
 * Enregistre une demande d'accompagnement comptable public.
 * Utilise la service role key côté serveur uniquement.
 */

import { NextResponse } from "next/server";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const DEFAULT_ORG_ID =
  process.env.CCME_ORGANIZATION_ID ?? "00000000-0000-4000-8000-000000000001";

const ALLOWED_SERVICES = new Set([
  "tenue_comptable",
  "revision_comptable",
  "declaration_tva",
  "declarations_fiscales",
  "paie_cnss",
  "etats_financiers",
  "reporting_mensuel",
  "conseil_fiscal",
  "assistance_controle_fiscal",
]);

const ALLOWED_VAT = new Set(["monthly", "quarterly", "not_subject"]);

type RequestBody = {
  company_name: string;
  legal_form?: string;
  ice?: string;
  identifiant_fiscal?: string;
  rc_number?: string;
  cnss_number?: string;
  city?: string;
  accounting_regime?: string;
  vat_regime?: string;
  payroll?: boolean;
  number_of_employees?: number;
  estimated_monthly_invoices?: number;
  bank_accounts_count?: number;
  requested_services?: string[];
  contact_name?: string;
  contact_email?: string;
  contact_phone?: string;
  notes?: string;
};

function jsonErr(msg: string, status: number, dev?: unknown) {
  const body: Record<string, unknown> = { error: msg };
  if (process.env.NODE_ENV === "development" && dev !== undefined) {
    body.details = dev;
  }
  return NextResponse.json(body, { status });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;

    if (!body.company_name?.trim()) {
      return jsonErr("Nom de la société obligatoire.", 400);
    }
    if (!body.contact_email?.trim() || !body.contact_email.includes("@")) {
      return jsonErr("Email de contact valide obligatoire.", 400);
    }

    const services = (body.requested_services ?? []).filter((s) =>
      ALLOWED_SERVICES.has(s)
    );

    const vatRegime = body.vat_regime
      ? ALLOWED_VAT.has(body.vat_regime)
        ? body.vat_regime
        : null
      : null;

    if (!isSupabaseAdminConfigured()) {
      // Mode dev sans Supabase : on acquitte quand même
      return NextResponse.json({
        ok: true,
        id: null,
        warning: "Supabase non configuré — demande non persistée.",
      });
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("accounting_requests")
      .insert({
        organization_id: DEFAULT_ORG_ID,
        company_name: body.company_name.trim(),
        legal_form: body.legal_form?.trim() || null,
        ice: body.ice?.trim() || null,
        identifiant_fiscal: body.identifiant_fiscal?.trim() || null,
        rc_number: body.rc_number?.trim() || null,
        cnss_number: body.cnss_number?.trim() || null,
        city: body.city?.trim() || null,
        accounting_regime: body.accounting_regime?.trim() || null,
        vat_regime: vatRegime,
        payroll: body.payroll ?? false,
        number_of_employees:
          body.number_of_employees != null
            ? parseInt(String(body.number_of_employees), 10) || null
            : null,
        estimated_monthly_invoices:
          body.estimated_monthly_invoices != null
            ? parseInt(String(body.estimated_monthly_invoices), 10) || null
            : null,
        bank_accounts_count:
          body.bank_accounts_count != null
            ? parseInt(String(body.bank_accounts_count), 10) || null
            : null,
        requested_services: services,
        contact_name: body.contact_name?.trim() || null,
        contact_email: body.contact_email.trim(),
        contact_phone: body.contact_phone?.trim() || null,
        notes: body.notes?.trim() || null,
        status: "new",
      })
      .select("id")
      .single();

    if (error) {
      return jsonErr(
        "Erreur lors de l'enregistrement de la demande. Réessayez.",
        500,
        { message: error.message, code: error.code, details: error.details, hint: error.hint }
      );
    }

    return NextResponse.json({ ok: true, id: data?.id ?? null });
  } catch (e) {
    return jsonErr(
      e instanceof Error ? e.message : "Erreur serveur inattendue.",
      500,
      e instanceof Error ? { message: e.message } : e
    );
  }
}
