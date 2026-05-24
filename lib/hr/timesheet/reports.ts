import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { parseClientIdForDb } from "./db-helpers";
import { calculateClientTimeCost } from "./billing";
import { listTimesheetEntries } from "./repository";
import { resolvePeriodRange } from "./period";
import type { PeriodFilter, TimesheetEntryRow } from "./types";

export type ClientTimesheetReport = {
  clientId: string;
  clientName: string;
  totalMinutes: number;
  billableMinutes: number;
  nonBillableMinutes: number;
  totalCost: number;
  billableAmount: number;
  amountInvoiced: number;
  profitabilityPct: number | null;
  byStaff: Array<{ staffId: string; staffName: string; minutes: number }>;
  byCategory: Array<{ code: string; label: string; minutes: number }>;
  byMission: Array<{ missionId: string; title: string; minutes: number }>;
  byObligation: Array<{ obligationId: string; title: string; minutes: number }>;
  openObligations: number;
  completedObligations: number;
  lateObligations: number;
};

export type EmployeeTimesheetReport = {
  employeeId: string;
  employeeName: string;
  totalMinutes: number;
  productiveMinutes: number;
  nonProductiveMinutes: number;
  billableMinutes: number;
  nonBillableMinutes: number;
  productivityPct: number;
  billablePct: number;
  clientsHandled: number;
  missionsHandled: number;
  obligationsHandled: number;
  completedTasks: number;
  lateTasks: number;
};

export type ObligationTimesheetReport = {
  obligationId: string;
  title: string;
  clientName?: string;
  staffName?: string;
  assignedTo?: string | null;
  totalMinutes: number;
  status?: string;
  dueDate?: string;
  billingStatus: string;
  isLate: boolean;
  notes?: string | null;
};

function groupBy<T>(items: T[], keyFn: (item: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const item of items) {
    const k = keyFn(item);
    const arr = m.get(k) ?? [];
    arr.push(item);
    m.set(k, arr);
  }
  return m;
}

export async function reportByClient(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string
): Promise<ClientTimesheetReport[]> {
  const { from, to } = resolvePeriodRange(period, customFrom, customTo);
  const { entries } = await listTimesheetEntries({ from, to, limit: 2000 });
  const byClient = groupBy(
    entries.filter((e) => e.clientId),
    (e) => e.clientId!
  );

  const reports: ClientTimesheetReport[] = [];

  for (const [clientId, rows] of byClient) {
    const cost = await calculateClientTimeCost(clientId, from, to);
    const clientName = rows[0]?.clientName ?? clientId;

    const staffMap = new Map<string, { name: string; minutes: number }>();
    const catMap = new Map<string, number>();
    const missionMap = new Map<string, { title: string; minutes: number }>();
    const oblMap = new Map<string, { title: string; minutes: number }>();
    let amountInvoiced = 0;

    for (const r of rows) {
      const sm = staffMap.get(r.staffId) ?? { name: r.staffName ?? r.staffId, minutes: 0 };
      sm.minutes += r.durationMinutes;
      staffMap.set(r.staffId, sm);
      catMap.set(r.categoryCode, (catMap.get(r.categoryCode) ?? 0) + r.durationMinutes);
      if (r.missionId) {
        const m = missionMap.get(r.missionId) ?? { title: r.missionTitle ?? r.missionId, minutes: 0 };
        m.minutes += r.durationMinutes;
        missionMap.set(r.missionId, m);
      }
      const oblId = r.obligationId ?? r.formalityId;
      if (oblId) {
        const o = oblMap.get(oblId) ?? { title: r.obligationTitle ?? oblId, minutes: 0 };
        o.minutes += r.durationMinutes;
        oblMap.set(oblId, o);
      }
      if (r.billingStatus === "facture") {
        amountInvoiced += r.billableAmount ?? 0;
      }
    }

    const oblStats = await clientObligationStats(clientId);
    const profitabilityPct =
      cost.totalCost > 0 && amountInvoiced > 0
        ? Math.round(((amountInvoiced - cost.totalCost) / cost.totalCost) * 1000) / 10
        : null;

    reports.push({
      clientId,
      clientName,
      totalMinutes: cost.totalMinutes,
      billableMinutes: cost.billableMinutes,
      nonBillableMinutes: cost.totalMinutes - cost.billableMinutes,
      totalCost: cost.totalCost,
      billableAmount: cost.billableAmount,
      amountInvoiced,
      profitabilityPct,
      byStaff: [...staffMap.entries()].map(([staffId, v]) => ({
        staffId,
        staffName: v.name,
        minutes: v.minutes,
      })),
      byCategory: [...catMap.entries()].map(([code, minutes]) => ({
        code,
        label: code,
        minutes,
      })),
      byMission: [...missionMap.entries()].map(([missionId, v]) => ({
        missionId,
        title: v.title,
        minutes: v.minutes,
      })),
      byObligation: [...oblMap.entries()].map(([obligationId, v]) => ({
        obligationId,
        title: v.title,
        minutes: v.minutes,
      })),
      ...oblStats,
    });
  }

  return reports.sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export type MissionTimesheetReport = {
  missionId: string;
  title: string;
  clientName?: string;
  totalMinutes: number;
  billableMinutes: number;
  staffNames: string[];
};

export async function reportByMission(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string
): Promise<MissionTimesheetReport[]> {
  const { from, to } = resolvePeriodRange(period, customFrom, customTo);
  const { entries } = await listTimesheetEntries({ from, to, limit: 2000 });
  const withMission = entries.filter((e) => e.missionId);
  const byMission = groupBy(withMission, (e) => e.missionId!);
  const reports: MissionTimesheetReport[] = [];

  for (const [missionId, rows] of byMission) {
    const staffNames = [...new Set(rows.map((r) => r.staffName ?? r.staffId))];
    let billable = 0;
    let total = 0;
    for (const r of rows) {
      total += r.durationMinutes;
      if (r.isBillable) billable += r.durationMinutes;
    }
    reports.push({
      missionId,
      title: rows[0]?.missionTitle ?? missionId,
      clientName: rows[0]?.clientName ?? undefined,
      totalMinutes: total,
      billableMinutes: billable,
      staffNames,
    });
  }
  return reports.sort((a, b) => b.totalMinutes - a.totalMinutes);
}

async function clientObligationStats(clientId: string) {
  if (!isSupabaseAdminConfigured()) {
    return { openObligations: 0, completedObligations: 0, lateObligations: 0 };
  }
  const clientDbId = parseClientIdForDb(clientId);
  if (clientDbId == null) {
    return { openObligations: 0, completedObligations: 0, lateObligations: 0 };
  }
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const [open, completed, late] = await Promise.all([
    admin
      .from("obligations")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientDbId)
      .not("status", "in", "(termine,paye,annule,archive)"),
    admin
      .from("obligations")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientDbId)
      .in("status", ["termine", "paye"]),
    admin
      .from("obligations")
      .select("id", { count: "exact", head: true })
      .eq("client_id", clientDbId)
      .or(`status.eq.en_retard,due_date.lt.${today}`),
  ]);
  return {
    openObligations: open.count ?? 0,
    completedObligations: completed.count ?? 0,
    lateObligations: late.count ?? 0,
  };
}

export async function reportByEmployee(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string
): Promise<EmployeeTimesheetReport[]> {
  const { from, to } = resolvePeriodRange(period, customFrom, customTo);
  const { entries } = await listTimesheetEntries({ from, to, limit: 2000 });
  const byStaff = groupBy(entries, (e) => e.staffId);

  const taskStats = await loadEmployeeTaskStats(from, to);

  return [...byStaff.entries()].map(([employeeId, rows]) => {
    let total = 0;
    let productive = 0;
    let billable = 0;
    const clients = new Set<string>();
    const missions = new Set<string>();
    const obligations = new Set<string>();

    for (const r of rows) {
      total += r.durationMinutes;
      if (r.productivityType === "productive") productive += r.durationMinutes;
      if (r.isBillable) billable += r.durationMinutes;
      if (r.clientId) clients.add(r.clientId);
      if (r.missionId) missions.add(r.missionId);
      if (r.obligationId) obligations.add(r.obligationId);
    }

    const ts = taskStats.get(employeeId) ?? { completed: 0, late: 0 };

    return {
      employeeId,
      employeeName: rows[0]?.staffName ?? employeeId,
      totalMinutes: total,
      productiveMinutes: productive,
      nonProductiveMinutes: total - productive,
      billableMinutes: billable,
      nonBillableMinutes: total - billable,
      productivityPct: total > 0 ? Math.round((productive / total) * 1000) / 10 : 0,
      billablePct: total > 0 ? Math.round((billable / total) * 1000) / 10 : 0,
      clientsHandled: clients.size,
      missionsHandled: missions.size,
      obligationsHandled: obligations.size,
      completedTasks: ts.completed,
      lateTasks: ts.late,
    };
  });
}

async function loadEmployeeTaskStats(from: string, to: string) {
  const map = new Map<string, { completed: number; late: number }>();
  if (!isSupabaseAdminConfigured()) return map;
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: completed } = await admin
    .from("hr_tasks")
    .select("assigned_to")
    .eq("status", "completed")
    .gte("completed_at", `${from}T00:00:00`)
    .lte("completed_at", `${to}T23:59:59`);

  for (const t of completed ?? []) {
    const id = t.assigned_to as string;
    if (!id) continue;
    const cur = map.get(id) ?? { completed: 0, late: 0 };
    cur.completed += 1;
    map.set(id, cur);
  }

  const { data: late } = await admin
    .from("hr_tasks")
    .select("assigned_to")
    .not("status", "in", "(completed,cancelled,archived)")
    .lt("due_date", today);

  for (const t of late ?? []) {
    const id = t.assigned_to as string;
    if (!id) continue;
    const cur = map.get(id) ?? { completed: 0, late: 0 };
    cur.late += 1;
    map.set(id, cur);
  }

  return map;
}

export async function reportByObligation(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string
): Promise<ObligationTimesheetReport[]> {
  const { from, to } = resolvePeriodRange(period, customFrom, customTo);
  const { entries } = await listTimesheetEntries({ from, to, limit: 2000 });
  const withObl = entries.filter((e) => e.obligationId || e.formalityId);
  const byObl = groupBy(withObl, (e) => e.obligationId ?? e.formalityId!);

  if (!isSupabaseAdminConfigured()) return [];

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const reports: ObligationTimesheetReport[] = [];

  for (const [obligationId, rows] of byObl) {
    const { data: obl } = await admin
      .from("obligations")
      .select("title, status, due_date, notes, assigned_to, clients(raison_sociale, name)")
      .eq("id", obligationId)
      .maybeSingle();

    const totalMinutes = rows.reduce((s, r) => s + r.durationMinutes, 0);
    const dueDate = obl?.due_date as string | undefined;
    const isLate =
      obl?.status === "en_retard" || (dueDate != null && dueDate < today && obl?.status !== "termine");

    let assigneeName: string | null = null;
    if (obl?.assigned_to) {
      const { data: sp } = await admin
        .from("staff_profiles")
        .select("first_name, last_name")
        .eq("id", obl.assigned_to as string)
        .maybeSingle();
      if (sp) assigneeName = `${sp.first_name ?? ""} ${sp.last_name ?? ""}`.trim();
    }

    reports.push({
      obligationId,
      title: String(obl?.title ?? rows[0]?.obligationTitle ?? obligationId),
      clientName: (obl?.clients as { raison_sociale?: string; name?: string } | null)?.raison_sociale,
      staffName: assigneeName ?? rows[0]?.staffName,
      assignedTo: (obl?.assigned_to as string) ?? null,
      totalMinutes,
      status: obl?.status as string | undefined,
      dueDate,
      billingStatus: rows[0]?.billingStatus ?? "non_facture",
      isLate: Boolean(isLate),
      notes: obl?.notes as string | null,
    });
  }

  return reports.sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export type TimesheetHistoryRow = {
  id: string;
  staffId: string;
  workedOn: string;
  staffName: string;
  clientName?: string;
  obligationTitle?: string;
  categoryLabel: string;
  durationMinutes: number;
  isBillable: boolean;
  billingStatus: string;
  billableAmount: number | null;
  validationStatus: string;
  description?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  isTimerEntry: boolean;
};

export async function reportHistory(
  period: PeriodFilter,
  customFrom?: string,
  customTo?: string,
  staffId?: string
): Promise<TimesheetHistoryRow[]> {
  const { from, to } = resolvePeriodRange(period, customFrom, customTo);
  const { entries } = await listTimesheetEntries({
    from,
    to,
    staffId,
    limit: 500,
  });

  return entries.map((e) => ({
    id: e.id,
    staffId: e.staffId,
    workedOn: e.workedOn,
    staffName: e.staffName ?? e.staffId,
    clientName: e.clientName ?? undefined,
    obligationTitle: e.obligationTitle ?? undefined,
    categoryLabel: e.categoryLabel ?? e.categoryCode,
    durationMinutes: e.durationMinutes,
    isBillable: e.isBillable,
    billingStatus: e.billingStatus,
    billableAmount: e.billableAmount ?? null,
    validationStatus: e.validationStatus,
    description: e.description,
    startTime: e.startTime,
    endTime: e.endTime,
    isTimerEntry: e.isTimerEntry,
  }));
}

export function formatMinutes(m: number): string {
  const h = Math.floor(m / 60);
  const min = m % 60;
  if (h === 0) return `${min} min`;
  return `${h}h${min > 0 ? ` ${min}min` : ""}`;
}
