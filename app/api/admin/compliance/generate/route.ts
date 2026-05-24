import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { findCatalogEntry, getRecurringObligations } from "@/lib/compliance/catalog";
import type { ObligationFrequency } from "@/lib/compliance/types";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * POST /api/admin/compliance/generate
 * Body: { client_id?: string, year?: number, month?: number }
 *
 * Génère les échéances à partir de la table `client_obligations` (obligations
 * récurrentes uniquement). Aucune échéance ponctuelle n'est jamais générée.
 *
 * Si client_id est fourni, ne génère que pour ce client.
 * Sinon, génère pour tous les clients ayant des obligations actives.
 */
export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const body = await request.json().catch(() => ({}));
  const targetClientId: string | undefined = body.client_id;
  const targetYear: number = body.year || new Date().getFullYear();
  const targetMonth: number | undefined = body.month;

  const admin = createAdminClient();

  let q = admin
    .from("client_obligations")
    .select("client_id, obligation_code, frequency, deadline_day, start_date, end_date")
    .eq("enabled", true)
    .eq("status", "active");

  if (targetClientId) q = q.eq("client_id", targetClientId);

  const { data: clientObligations, error } = await q;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const recurringCodes = new Set(getRecurringObligations().map((o) => o.code));
  const inserts: Array<Record<string, unknown>> = [];

  for (const row of clientObligations || []) {
    const code = (row as { obligation_code: string }).obligation_code;
    if (!recurringCodes.has(code)) continue;

    const entry = findCatalogEntry(code);
    if (!entry || !entry.isRecurring) continue;

    const frequency = entry.frequency as ObligationFrequency;
    const dueDay = entry.dueDay ?? 30;
    const periods = computePeriods(frequency, targetYear, targetMonth);

    for (const p of periods) {
      inserts.push({
        obligation_code: code,
        title: entry.label,
        client_id: (row as { client_id: number }).client_id,
        due_date: p.dueDate,
        period_start: p.periodStart,
        period_end: p.periodEnd,
        fiscal_period: p.label,
        frequency,
        status: "a_preparer",
        priority: "medium",
        risk_level: "medium",
        filing_platform: entry.filingPlatform ?? null,
        subcategory_code: entry.subcategory,
      });
    }
  }

  if (inserts.length === 0) {
    return NextResponse.json({ ok: true, generated: 0 });
  }

  const { error: insertError } = await admin
    .from("obligations")
    .upsert(inserts, { onConflict: "client_id,obligation_code,due_date", ignoreDuplicates: true });

  if (insertError) {
    return NextResponse.json({ error: insertError.message, generated: 0 }, { status: 500 });
  }

  return NextResponse.json({ ok: true, generated: inserts.length });
}

function pad(n: number) {
  return n.toString().padStart(2, "0");
}

function computePeriods(
  frequency: ObligationFrequency,
  year: number,
  onlyMonth?: number,
): Array<{ dueDate: string; periodStart: string; periodEnd: string; label: string }> {
  if (frequency === "monthly") {
    const months = onlyMonth ? [onlyMonth] : Array.from({ length: 12 }, (_, i) => i + 1);
    return months.map((m) => {
      const lastDay = new Date(year, m, 0).getDate();
      const periodStart = `${year}-${pad(m)}-01`;
      const periodEnd = `${year}-${pad(m)}-${pad(lastDay)}`;
      const dueDate = `${year}-${pad(m === 12 ? 1 : m + 1)}-${pad(Math.min(20, lastDay))}`;
      return { dueDate, periodStart, periodEnd, label: `${pad(m)}/${year}` };
    });
  }
  if (frequency === "quarterly") {
    const quarters = [1, 4, 7, 10];
    return quarters.map((startMonth) => {
      const endMonth = startMonth + 2;
      const lastDay = new Date(year, endMonth, 0).getDate();
      const periodStart = `${year}-${pad(startMonth)}-01`;
      const periodEnd = `${year}-${pad(endMonth)}-${pad(lastDay)}`;
      const dueMonth = endMonth === 12 ? 1 : endMonth + 1;
      const dueYear = endMonth === 12 ? year + 1 : year;
      const dueDate = `${dueYear}-${pad(dueMonth)}-20`;
      return { dueDate, periodStart, periodEnd, label: `T${Math.ceil(startMonth / 3)}/${year}` };
    });
  }
  if (frequency === "annual") {
    return [
      {
        dueDate: `${year + 1}-03-31`,
        periodStart: `${year}-01-01`,
        periodEnd: `${year}-12-31`,
        label: `${year}`,
      },
    ];
  }
  return [];
}
