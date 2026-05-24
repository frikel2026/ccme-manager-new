import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  getBillableTimesheetEntries,
  markTimesheetEntriesAsInvoiced,
} from "@/lib/hr/timesheet/billing";
import { canManageTimesheets } from "@/lib/hr/timesheet/permissions";
import { resolvePeriodRange } from "@/lib/hr/timesheet/period";
import type { PeriodFilter } from "@/lib/hr/timesheet/types";

export const runtime = "nodejs";

/** Entrées timesheet « À facturer » pour intégration module Facturation */
export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  if (!clientId) {
    return NextResponse.json({ error: "client_id requis" }, { status: 400 });
  }

  const period = (searchParams.get("period") ?? "month") as PeriodFilter;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;
  const range = resolvePeriodRange(period, from, to);

  const entries = await getBillableTimesheetEntries(clientId, range.from, range.to);
  return NextResponse.json({ ok: true, entries, period: range });
}

/** Marque des entrées comme facturées et les lie à une facture */
export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const entryIds = body.entry_ids as string[] | undefined;
  const invoiceId = body.invoice_id as string | undefined;

  if (!entryIds?.length || !invoiceId) {
    return NextResponse.json({ error: "entry_ids et invoice_id requis" }, { status: 400 });
  }

  const result = await markTimesheetEntriesAsInvoiced(entryIds, invoiceId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
