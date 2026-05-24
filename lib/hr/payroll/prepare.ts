import { createAdminClient } from "@/lib/supabase/admin";
import { staffFullName } from "@/lib/auth/staff-roles";
import type { PayrollPeriodStatus, PayrollPrepareResult, PayrollPreparationRow } from "./types";

export function periodToMonthStart(period: string): string {
  const m = period.match(/^(\d{4})-(\d{2})$/);
  if (!m) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
  }
  return `${m[1]}-${m[2]}-01`;
}

export function periodEndExclusive(monthStart: string): string {
  const d = new Date(monthStart);
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export function formatPeriodLabel(period: string): string {
  const start = periodToMonthStart(period);
  const d = new Date(start);
  return d.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

function num(v: unknown): number {
  if (v == null || v === "") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

type CompRow = {
  staff_id: string;
  salary_type: string | null;
  base_salary: number | null;
  hourly_rate: number | null;
  fixed_bonus: number | null;
  variable_bonus: number | null;
  allowances: number | null;
  deductions: number | null;
};

export async function preparePayrollPeriod(period: string): Promise<PayrollPrepareResult> {
  const admin = createAdminClient();
  const monthStart = periodToMonthStart(period);
  const monthEnd = periodEndExclusive(monthStart);

  const { data: staffRows, error: staffErr } = await admin
    .from("staff_profiles")
    .select("id, first_name, last_name, matricule, department, job_title, is_active")
    .eq("is_active", true)
    .order("last_name");

  if (staffErr) {
    console.error("[preparePayrollPeriod] staff", staffErr.message);
    return emptyResult(period);
  }

  if (!staffRows?.length) {
    return emptyResult(period);
  }

  const ids = staffRows.map((s) => s.id);

  const [compRes, tsRes, attRes, metricsRes] = await Promise.all([
    admin
      .from("staff_compensation")
      .select(
        "staff_id, salary_type, base_salary, hourly_rate, fixed_bonus, variable_bonus, allowances, deductions"
      )
      .in("staff_id", ids),
    admin.from("timesheets").select("staff_id, hours").gte("worked_on", monthStart).lt("worked_on", monthEnd),
    admin
      .from("attendance_records")
      .select("staff_id, status, is_late, overtime_minutes")
      .gte("attendance_date", monthStart)
      .lt("attendance_date", monthEnd),
    admin
      .from("payroll_metrics")
      .select(
        "id, staff_id, worked_hours, overtime_hours, delay_count, absence_days, productivity_bonus, performance_bonus, attendance_bonus, total_bonus, export_status"
      )
      .eq("period_month", monthStart)
      .in("staff_id", ids),
  ]);

  const compMap = new Map<string, CompRow>();
  for (const c of compRes.data ?? []) {
    compMap.set(c.staff_id as string, c as CompRow);
  }

  const hoursMap = new Map<string, number>();
  for (const t of tsRes.data ?? []) {
    const sid = t.staff_id as string;
    hoursMap.set(sid, (hoursMap.get(sid) ?? 0) + num(t.hours));
  }

  const overtimeMap = new Map<string, number>();
  const delayMap = new Map<string, number>();
  const absenceMap = new Map<string, number>();
  for (const a of attRes.data ?? []) {
    const sid = a.staff_id as string;
    if (a.is_late) delayMap.set(sid, (delayMap.get(sid) ?? 0) + 1);
    if (a.status === "absent" || a.status === "on_leave") {
      absenceMap.set(sid, (absenceMap.get(sid) ?? 0) + 1);
    }
    const otH = num(a.overtime_minutes) / 60;
    if (otH > 0) overtimeMap.set(sid, (overtimeMap.get(sid) ?? 0) + otH);
  }

  const metricsMap = new Map<string, Record<string, unknown>>();
  for (const m of metricsRes.data ?? []) {
    metricsMap.set(m.staff_id as string, m);
  }

  const rows: PayrollPreparationRow[] = staffRows.map((s) => {
    const comp = compMap.get(s.id);
    const saved = metricsMap.get(s.id);
    const worked = saved?.worked_hours != null ? num(saved.worked_hours) : round2(hoursMap.get(s.id) ?? 0);
    const overtime =
      saved?.overtime_hours != null ? num(saved.overtime_hours) : round2(overtimeMap.get(s.id) ?? 0);
    const delays = saved?.delay_count != null ? Number(saved.delay_count) : delayMap.get(s.id) ?? 0;
    const absences =
      saved?.absence_days != null ? num(saved.absence_days) : absenceMap.get(s.id) ?? 0;

    const fixedBonus = num(comp?.fixed_bonus);
    const variableBonus = num(comp?.variable_bonus);
    const allowances = num(comp?.allowances);
    const deductions = num(comp?.deductions);
    const prodBonus = num(saved?.productivity_bonus);
    const perfBonus = num(saved?.performance_bonus);
    const attBonus = num(saved?.attendance_bonus);

    const salaryType = comp?.salary_type ?? "monthly";
    const baseSalary = comp?.base_salary != null ? num(comp.base_salary) : null;
    const hourlyRate = comp?.hourly_rate != null ? num(comp.hourly_rate) : null;

    let gross = 0;
    if (comp) {
      const hr = hourlyRate ?? 0;
      const bs = baseSalary ?? 0;
      if (salaryType === "hourly" && hr > 0) {
        gross = hr * worked + hr * 1.25 * overtime;
      } else if (bs > 0) {
        gross = bs;
        if (overtime > 0 && hr > 0) {
          gross += hr * 1.25 * overtime;
        } else if (overtime > 0) {
          gross += (bs / 191) * 1.25 * overtime;
        }
      }
    }

    const totalBonus =
      saved?.total_bonus != null
        ? num(saved.total_bonus)
        : round2(fixedBonus + variableBonus + allowances + prodBonus + perfBonus + attBonus);

    gross = round2(gross + totalBonus);
    const estimatedNet = round2(Math.max(0, gross - deductions));

    return {
      id: s.id,
      staff_id: s.id,
      name: staffFullName(s.first_name as string, s.last_name as string),
      matricule: (s.matricule as string) ?? null,
      department: (s.department as string) ?? null,
      job_title: (s.job_title as string) ?? null,
      salary_type: comp?.salary_type ?? null,
      base_salary: baseSalary,
      hourly_rate: hourlyRate,
      worked_hours: worked,
      overtime_hours: overtime,
      delay_count: delays,
      absence_days: absences,
      fixed_bonus: fixedBonus,
      variable_bonus: variableBonus,
      allowances,
      productivity_bonus: prodBonus,
      performance_bonus: perfBonus,
      attendance_bonus: attBonus,
      total_bonus: totalBonus,
      deductions,
      gross_pay: gross,
      estimated_net: estimatedNet,
      has_compensation: !!comp && ((baseSalary ?? 0) > 0 || (hourlyRate ?? 0) > 0),
      export_status: (saved?.export_status as PayrollPeriodStatus) ?? "draft",
      metrics_id: (saved?.id as string) ?? null,
    };
  });

  const summary = {
    period,
    period_label: formatPeriodLabel(period),
    staff_count: rows.length,
    total_gross: round2(rows.reduce((a, r) => a + r.gross_pay, 0)),
    total_net: round2(rows.reduce((a, r) => a + r.estimated_net, 0)),
    total_hours: round2(rows.reduce((a, r) => a + r.worked_hours, 0)),
    missing_compensation: rows.filter((r) => !r.has_compensation).length,
  };

  return { source: "supabase", period, summary, rows };
}

function emptyResult(period: string): PayrollPrepareResult {
  return {
    source: "supabase",
    period,
    summary: {
      period,
      period_label: formatPeriodLabel(period),
      staff_count: 0,
      total_gross: 0,
      total_net: 0,
      total_hours: 0,
      missing_compensation: 0,
    },
    rows: [],
  };
}

export async function savePayrollMetrics(
  period: string,
  rows: PayrollPreparationRow[],
  exportStatus: PayrollPeriodStatus = "draft"
): Promise<{ saved: number; error?: string }> {
  const admin = createAdminClient();
  const monthStart = periodToMonthStart(period);
  const orgId = "00000000-0000-4000-8000-000000000001";

  const payload = rows.map((r) => ({
    organization_id: orgId,
    staff_id: r.staff_id,
    period_month: monthStart,
    worked_hours: r.worked_hours,
    overtime_hours: r.overtime_hours,
    delay_count: r.delay_count,
    absence_days: r.absence_days,
    productivity_bonus: r.productivity_bonus,
    performance_bonus: r.performance_bonus,
    attendance_bonus: r.attendance_bonus,
    total_bonus: r.total_bonus,
    export_status: exportStatus,
    metadata: {
      gross_pay: r.gross_pay,
      estimated_net: r.estimated_net,
      deductions: r.deductions,
    },
  }));

  const { error } = await admin.from("payroll_metrics").upsert(payload, {
    onConflict: "staff_id,period_month",
  });

  if (error) {
    console.error("[savePayrollMetrics]", error.message);
    return { saved: 0, error: error.message };
  }
  return { saved: payload.length };
}
