import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { TimesheetEntryRow } from "./types";
import { listTimesheetEntries } from "./repository";

export async function getBillableTimesheetEntries(
  clientId: string,
  from: string,
  to: string
): Promise<TimesheetEntryRow[]> {
  const { entries } = await listTimesheetEntries({ clientId, from, to, limit: 500 });
  return entries.filter((e) => e.isBillable && e.billingStatus === "a_facturer");
}

export async function markTimesheetEntriesAsInvoiced(
  entryIds: string[],
  invoiceId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAdminConfigured() || entryIds.length === 0) {
    return { ok: false, error: "Aucune entrée" };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("timesheets")
    .update({ billing_status: "facture", invoice_id: invoiceId })
    .in("id", entryIds);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function calculateClientTimeCost(
  clientId: string,
  from: string,
  to: string
): Promise<{
  totalMinutes: number;
  billableMinutes: number;
  totalCost: number;
  billableAmount: number;
}> {
  const { entries } = await listTimesheetEntries({ clientId, from, to, limit: 1000 });
  let totalMinutes = 0;
  let billableMinutes = 0;
  let totalCost = 0;
  let billableAmount = 0;

  for (const e of entries) {
    totalMinutes += e.durationMinutes;
    if (e.isBillable) {
      billableMinutes += e.durationMinutes;
      billableAmount += e.billableAmount ?? 0;
    }
    if (e.hourlyRate) {
      totalCost += (e.durationMinutes / 60) * e.hourlyRate;
    }
  }

  return {
    totalMinutes,
    billableMinutes,
    totalCost: Math.round(totalCost * 100) / 100,
    billableAmount: Math.round(billableAmount * 100) / 100,
  };
}

export async function calculateEmployeeProductivity(
  employeeId: string,
  from: string,
  to: string
): Promise<{
  totalMinutes: number;
  productiveMinutes: number;
  nonProductiveMinutes: number;
  billableMinutes: number;
  nonBillableMinutes: number;
  productivityPct: number;
  billablePct: number;
}> {
  const { entries } = await listTimesheetEntries({ staffId: employeeId, from, to, limit: 2000 });
  let totalMinutes = 0;
  let productiveMinutes = 0;
  let billableMinutes = 0;

  for (const e of entries) {
    totalMinutes += e.durationMinutes;
    if (e.productivityType === "productive") productiveMinutes += e.durationMinutes;
    if (e.isBillable) billableMinutes += e.durationMinutes;
  }

  const nonProductiveMinutes = totalMinutes - productiveMinutes;
  const nonBillableMinutes = totalMinutes - billableMinutes;

  return {
    totalMinutes,
    productiveMinutes,
    nonProductiveMinutes,
    billableMinutes,
    nonBillableMinutes,
    productivityPct: totalMinutes > 0 ? Math.round((productiveMinutes / totalMinutes) * 1000) / 10 : 0,
    billablePct: totalMinutes > 0 ? Math.round((billableMinutes / totalMinutes) * 1000) / 10 : 0,
  };
}
