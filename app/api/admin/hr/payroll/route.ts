import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { canViewSensitiveHrData, canEditSensitiveHrData } from "@/lib/hr/permissions";
import { preparePayrollPeriod, savePayrollMetrics } from "@/lib/hr/payroll/prepare";
import type { PayrollPeriodStatus } from "@/lib/hr/payroll/types";

export const runtime = "nodejs";

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!canViewSensitiveHrData(session.role)) {
    return NextResponse.json({ error: "Accès paie non autorisé" }, { status: 403 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true, source: "unconfigured", period: currentPeriod(), summary: null, rows: [] });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") ?? currentPeriod();
  const data = await preparePayrollPeriod(period);

  return NextResponse.json({ ok: true, ...data });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!canEditSensitiveHrData(session.role)) {
    return NextResponse.json({ error: "Modification paie non autorisée" }, { status: 403 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré" }, { status: 503 });
  }

  const body = await request.json();
  const period = (body.period as string) ?? currentPeriod();
  const action = body.action as string;

  if (action === "save") {
    const prepared = await preparePayrollPeriod(period);
    const status = (body.export_status as PayrollPeriodStatus) ?? "draft";
    const result = await savePayrollMetrics(period, prepared.rows, status);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, saved: result.saved, period });
  }

  if (action === "mark_ready") {
    const prepared = await preparePayrollPeriod(period);
    const result = await savePayrollMetrics(period, prepared.rows, "ready");
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 500 });
    }
    return NextResponse.json({ ok: true, saved: result.saved, period, export_status: "ready" });
  }

  const data = await preparePayrollPeriod(period);
  return NextResponse.json({ ok: true, ...data });
}
