import { NextResponse } from "next/server";
import { requireBillingApi } from "@/lib/billing/api-auth";

export const runtime = "nodejs";
export const maxDuration = 120;

const MONTH_NAMES_FR = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

function getQuarterLabel(month: number, year: number): string {
  const q = Math.ceil((month + 1) / 3);
  return `T${q} ${year}`;
}

interface BillingSettings {
  id: string;
  client_id: number;
  monthly_fee_ht: number;
  billing_frequency: string;
  vat_rate: number;
  apply_vat: boolean;
  payment_terms_days: number;
  billing_status: string;
  annual_balance_sheet_fee_ht: number;
  annual_pv_fee_ht: number;
  annual_tax_package_fee_ht: number;
  annual_legal_followup_fee_ht: number;
  annual_other_fee_ht: number;
  annual_other_fee_description: string;
  clients?: { id: number; raison_sociale: string; name: string };
}

/**
 * POST /api/admin/billing/recurring?action=preview|generate|validate
 *
 * Body: { period_type, period_start, period_end, client_ids?, include_annual_fees?, include_extra_fees? }
 */
export async function POST(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action") || "preview";
  const body = await request.json();

  const { period_type, period_start, period_end, client_ids, include_annual_fees, include_extra_fees } = body;

  if (!period_type || !period_start || !period_end) {
    return NextResponse.json({ error: "period_type, period_start et period_end requis" }, { status: 400 });
  }

  let settingsQuery = ctx.admin
    .from("client_billing_settings")
    .select("*, clients(id, raison_sociale, name)")
    .eq("billing_status", "active")
    .eq("billing_frequency", period_type);

  if (client_ids && client_ids.length > 0) {
    settingsQuery = settingsQuery.in("client_id", client_ids);
  }

  const { data: settings, error: settingsError } = await settingsQuery;
  if (settingsError) return NextResponse.json({ error: settingsError.message }, { status: 500 });

  const eligibleSettings = (settings || []) as BillingSettings[];

  const { data: existingInvoices } = await ctx.admin
    .from("invoices")
    .select("client_id")
    .eq("billing_source", "recurring")
    .eq("billing_period_start", period_start)
    .eq("billing_period_end", period_end)
    .eq("is_recurring_invoice", true);

  const existingClientIds = new Set((existingInvoices || []).map((i: { client_id: number }) => i.client_id));

  const eligible = eligibleSettings.filter((s) => !existingClientIds.has(s.client_id));
  const duplicates = eligibleSettings.filter((s) => existingClientIds.has(s.client_id));

  let extraFeesByClient: Record<number, Array<{ id: string; title: string; description: string; amount_ht: number; vat_rate: number }>> = {};
  if (include_extra_fees) {
    const clientIdsForFees = eligible.map((s) => s.client_id);
    if (clientIdsForFees.length > 0) {
      const { data: fees } = await ctx.admin
        .from("client_extra_fees")
        .select("*")
        .in("client_id", clientIdsForFees)
        .eq("invoice_status", "not_invoiced");
      for (const fee of fees || []) {
        if (!extraFeesByClient[fee.client_id]) extraFeesByClient[fee.client_id] = [];
        extraFeesByClient[fee.client_id].push(fee);
      }
    }
  }

  if (action === "preview") {
    const preview = eligible.map((s) => {
      const lines = buildInvoiceLines(s, period_type, period_start, period_end, include_annual_fees);
      const extras = extraFeesByClient[s.client_id] || [];
      const extraLines = extras.map((f) => ({
        description: `${f.title}${f.description ? " - " + f.description : ""}`,
        amount_ht: f.amount_ht,
        vat_rate: f.vat_rate,
      }));
      const allLines = [...lines, ...extraLines];
      const subtotal = allLines.reduce((sum, l) => sum + Number(l.amount_ht), 0);
      const vatAmount = s.apply_vat ? allLines.reduce((sum, l) => sum + Number(l.amount_ht) * (Number(l.vat_rate) / 100), 0) : 0;

      return {
        client_id: s.client_id,
        client_name: s.clients?.raison_sociale || s.clients?.name || "",
        monthly_fee_ht: s.monthly_fee_ht,
        billing_frequency: s.billing_frequency,
        lines: allLines,
        subtotal,
        vat_amount: Math.round(vatAmount * 100) / 100,
        total: Math.round((subtotal + vatAmount) * 100) / 100,
        extra_fees_count: extras.length,
      };
    });

    return NextResponse.json({
      ok: true,
      preview,
      summary: {
        total_eligible: eligible.length,
        total_duplicates: duplicates.length,
        total_amount: Math.round(preview.reduce((s, p) => s + p.total, 0) * 100) / 100,
      },
      duplicates: duplicates.map((d) => ({
        client_id: d.client_id,
        client_name: d.clients?.raison_sociale || "",
      })),
    });
  }

  if (action === "generate") {
    const { data: run } = await ctx.admin
      .from("recurring_invoice_runs")
      .insert({
        period_type,
        period_start,
        period_end,
        status: "draft",
        total_clients: eligible.length,
        generated_by: ctx.session.userId,
        generated_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (!run) return NextResponse.json({ error: "Échec création du run" }, { status: 500 });

    let totalGenerated = 0;
    let totalAmount = 0;

    for (const settings of eligible) {
      const lines = buildInvoiceLines(settings, period_type, period_start, period_end, include_annual_fees);
      const extras = extraFeesByClient[settings.client_id] || [];
      const extraLines = extras.map((f) => ({
        description: `${f.title}${f.description ? " - " + f.description : ""}`,
        amount_ht: f.amount_ht,
        vat_rate: f.vat_rate,
        extra_fee_id: f.id,
      }));
      const allLines = [...lines, ...extraLines];

      const subtotal = allLines.reduce((sum, l) => sum + Number(l.amount_ht), 0);
      const vatAmount = settings.apply_vat
        ? allLines.reduce((sum, l) => sum + Number(l.amount_ht) * (Number(l.vat_rate) / 100), 0)
        : 0;
      const total = subtotal + vatAmount;

      const invoiceNumber = await generateInvoiceNumber(ctx.admin);
      const dueDate = new Date(period_end);
      dueDate.setDate(dueDate.getDate() + (settings.payment_terms_days || 30));

      const { data: invoice } = await ctx.admin
        .from("invoices")
        .insert({
          client_id: settings.client_id,
          number: invoiceNumber,
          document_type: "invoice",
          status: "draft",
          issue_date: new Date().toISOString().slice(0, 10),
          due_date: dueDate.toISOString().slice(0, 10),
          subtotal,
          vat_amount: Math.round(vatAmount * 100) / 100,
          total: Math.round(total * 100) / 100,
          paid_amount: 0,
          billing_source: "recurring",
          billing_period_start: period_start,
          billing_period_end: period_end,
          recurring_run_id: run.id,
          is_recurring_invoice: true,
          notes: `Facturation ${period_type} - ${period_start} au ${period_end}`,
        })
        .select("id")
        .single();

      if (invoice) {
        const invoiceLines = allLines.map((line, idx) => ({
          invoice_id: invoice.id,
          description: line.description,
          quantity: 1,
          unit_price: line.amount_ht,
          vat_rate: settings.apply_vat ? line.vat_rate : 0,
          amount: line.amount_ht,
          position: idx + 1,
        }));

        await ctx.admin.from("invoice_lines").insert(invoiceLines);

        for (const extra of extraLines) {
          if ("extra_fee_id" in extra) {
            await ctx.admin
              .from("client_extra_fees")
              .update({ invoice_status: "invoiced", invoice_id: invoice.id, updated_at: new Date().toISOString() })
              .eq("id", (extra as { extra_fee_id: string }).extra_fee_id);
          }
        }

        totalGenerated++;
        totalAmount += total;
      }
    }

    await ctx.admin
      .from("recurring_invoice_runs")
      .update({
        status: "generated",
        total_invoices_generated: totalGenerated,
        total_amount: Math.round(totalAmount * 100) / 100,
      })
      .eq("id", run.id);

    return NextResponse.json({
      ok: true,
      run_id: run.id,
      total_generated: totalGenerated,
      total_amount: Math.round(totalAmount * 100) / 100,
    });
  }

  if (action === "validate") {
    const runId = body.run_id;
    if (!runId) return NextResponse.json({ error: "run_id requis" }, { status: 400 });

    await ctx.admin
      .from("invoices")
      .update({ status: "unpaid" })
      .eq("recurring_run_id", runId)
      .eq("status", "draft");

    await ctx.admin
      .from("recurring_invoice_runs")
      .update({ status: "validated" })
      .eq("id", runId);

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Action invalide" }, { status: 400 });
}

export async function GET(request: Request) {
  const ctx = await requireBillingApi();
  if ("error" in ctx) return ctx.error;

  const { searchParams } = new URL(request.url);
  const runId = searchParams.get("run_id");

  if (runId) {
    const { data: invoices } = await ctx.admin
      .from("invoices")
      .select("*, clients(id, raison_sociale, name)")
      .eq("recurring_run_id", runId)
      .order("created_at", { ascending: false });
    return NextResponse.json({ ok: true, invoices: invoices || [] });
  }

  const { data: runs } = await ctx.admin
    .from("recurring_invoice_runs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ ok: true, runs: runs || [] });
}

function buildInvoiceLines(
  settings: BillingSettings,
  periodType: string,
  periodStart: string,
  periodEnd: string,
  includeAnnualFees?: boolean
) {
  const year = new Date(periodStart).getFullYear();
  const month = new Date(periodStart).getMonth();
  const lines: Array<{ description: string; amount_ht: number; vat_rate: number }> = [];

  if (periodType === "monthly") {
    lines.push({
      description: `Honoraires comptables mensuels - ${MONTH_NAMES_FR[month]} ${year}`,
      amount_ht: Number(settings.monthly_fee_ht),
      vat_rate: Number(settings.vat_rate),
    });
  } else if (periodType === "quarterly") {
    lines.push({
      description: `Honoraires comptables trimestriels - ${getQuarterLabel(month, year)}`,
      amount_ht: Number(settings.monthly_fee_ht) * 3,
      vat_rate: Number(settings.vat_rate),
    });
  } else if (periodType === "annual") {
    lines.push({
      description: `Honoraires comptables annuels - Exercice ${year}`,
      amount_ht: Number(settings.monthly_fee_ht) * 12,
      vat_rate: Number(settings.vat_rate),
    });
  }

  if (includeAnnualFees && periodType === "annual") {
    if (Number(settings.annual_balance_sheet_fee_ht) > 0) {
      lines.push({
        description: `Prime de bilan / Honoraires de bilan - Exercice ${year}`,
        amount_ht: Number(settings.annual_balance_sheet_fee_ht),
        vat_rate: Number(settings.vat_rate),
      });
    }
    if (Number(settings.annual_pv_fee_ht) > 0) {
      lines.push({
        description: `Honoraires PV annuel - Exercice ${year}`,
        amount_ht: Number(settings.annual_pv_fee_ht),
        vat_rate: Number(settings.vat_rate),
      });
    }
    if (Number(settings.annual_tax_package_fee_ht) > 0) {
      lines.push({
        description: `Honoraires liasse fiscale - Exercice ${year}`,
        amount_ht: Number(settings.annual_tax_package_fee_ht),
        vat_rate: Number(settings.vat_rate),
      });
    }
    if (Number(settings.annual_legal_followup_fee_ht) > 0) {
      lines.push({
        description: `Honoraires suivi juridique annuel - Exercice ${year}`,
        amount_ht: Number(settings.annual_legal_followup_fee_ht),
        vat_rate: Number(settings.vat_rate),
      });
    }
    if (Number(settings.annual_other_fee_ht) > 0) {
      lines.push({
        description: `${settings.annual_other_fee_description || "Autres honoraires annuels"} - Exercice ${year}`,
        amount_ht: Number(settings.annual_other_fee_ht),
        vat_rate: Number(settings.vat_rate),
      });
    }
  }

  return lines;
}

async function generateInvoiceNumber(admin: ReturnType<typeof import("@/lib/supabase/admin").createAdminClient>) {
  const year = new Date().getFullYear();
  const prefix = `FAC-${year}-`;
  const { data } = await admin
    .from("invoices")
    .select("number")
    .like("number", `${prefix}%`)
    .order("number", { ascending: false })
    .limit(1);

  let seq = 1;
  if (data && data.length > 0) {
    const last = data[0].number as string;
    const num = parseInt(last.replace(prefix, ""), 10);
    if (!isNaN(num)) seq = num + 1;
  }
  return `${prefix}${String(seq).padStart(4, "0")}`;
}
