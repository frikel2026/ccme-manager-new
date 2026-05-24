import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { staffFullName } from "@/lib/auth/staff-roles";
import { generateAiInsights } from "./engines/ai-insights";
import {
  aggregateProductivityByStaff,
  calculateAttendanceScore,
} from "./engines/productivity";
import type { StaffMember, TeamDashboardStats, TimesheetEntry } from "./types";

export type HrDataSource = "supabase" | "unconfigured";

const EMPTY_STATS: TeamDashboardStats = {
  totalEmployees: 0,
  presentToday: 0,
  absentToday: 0,
  lateToday: 0,
  remoteToday: 0,
  activeDossiers: 0,
  tasksCompletedToday: 0,
  delayedObligations: 0,
  totalTrackedHours: 0,
  avgProductivityScore: 0,
};

function staffNameFromJoin(
  joined: { first_name: string; last_name: string } | { first_name: string; last_name: string }[] | null | undefined
): string | undefined {
  if (!joined) return undefined;
  const sp = Array.isArray(joined) ? joined[0] : joined;
  if (!sp) return undefined;
  return staffFullName(sp.first_name, sp.last_name);
}

function sinceDays(days: number): string {
  return new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
}

/** Calcule productivité / présence à partir du pointage et des timesheets (30 j.). */
async function computeActivityScores(
  admin: ReturnType<typeof createAdminClient>,
  staffIds: string[]
): Promise<Map<string, { productivity: number | null; attendance: number | null }>> {
  const result = new Map<string, { productivity: number | null; attendance: number | null }>();
  if (staffIds.length === 0) return result;

  const fromDate = sinceDays(30);

  const [tsRes, attRes, tasksRes] = await Promise.all([
    admin
      .from("timesheets")
      .select("staff_id, hours, billable, staff_profiles(first_name, last_name)")
      .in("staff_id", staffIds)
      .gte("worked_on", fromDate),
    admin
      .from("attendance_records")
      .select("staff_id, status, is_late")
      .in("staff_id", staffIds)
      .gte("attendance_date", fromDate),
    admin
      .from("hr_tasks")
      .select("assigned_to")
      .in("assigned_to", staffIds)
      .eq("status", "completed")
      .gte("completed_at", `${fromDate}T00:00:00`),
  ]);

  const tasksByStaff: Record<string, number> = {};
  for (const t of tasksRes.data ?? []) {
    const id = (t as { assigned_to: string }).assigned_to;
    if (id) tasksByStaff[id] = (tasksByStaff[id] ?? 0) + 1;
  }

  const entries: TimesheetEntry[] = (tsRes.data ?? []).map((row) => ({
    id: "",
    staff_id: row.staff_id,
    staff_name: staffNameFromJoin(row.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
    worked_on: "",
    hours: Number(row.hours),
    time_category: "productive" as const,
    billable: row.billable,
  }));

  const productivityMetrics = aggregateProductivityByStaff(entries, tasksByStaff, {});
  const prodMap = new Map(productivityMetrics.map((m) => [m.staffId, m.efficiencyScore]));

  const attByStaff = new Map<string, { present: number; late: number; absent: number; total: number }>();
  for (const r of attRes.data ?? []) {
    const sid = (r as { staff_id: string }).staff_id;
    const cur = attByStaff.get(sid) ?? { present: 0, late: 0, absent: 0, total: 0 };
    cur.total += 1;
    const st = (r as { status: string }).status;
    if (st === "present" || st === "remote") cur.present += 1;
    else if (st === "late") {
      cur.late += 1;
      cur.present += 1;
    } else if (st === "absent") cur.absent += 1;
    attByStaff.set(sid, cur);
  }

  for (const id of staffIds) {
    const hasTs = entries.some((e) => e.staff_id === id);
    const att = attByStaff.get(id);
    const hasAtt = att && att.total > 0;

    result.set(id, {
      productivity: hasTs ? prodMap.get(id) ?? null : null,
      attendance: hasAtt
        ? calculateAttendanceScore(att!.present, att!.late, att!.absent, att!.total)
        : null,
    });
  }

  return result;
}

function mapStaffRow(
  s: Record<string, unknown>,
  ep: Record<string, unknown> | undefined,
  scores: { productivity: number | null; attendance: number | null }
): StaffMember {
  const storedProd = ep?.productivity_score != null ? Number(ep.productivity_score) : null;
  const storedAtt = ep?.attendance_score != null ? Number(ep.attendance_score) : null;

  return {
    id: String(s.id),
    first_name: String(s.first_name),
    last_name: String(s.last_name),
    email: String(s.email),
    role: String(s.role),
    department: s.department as string | null,
    job_title: s.job_title as string | null,
    phone: s.phone as string | null,
    hire_date: s.hire_date as string | null,
    hourly_rate: s.hourly_rate != null ? Number(s.hourly_rate) : null,
    is_active: Boolean(s.is_active),
    productivity_score: scores.productivity ?? (storedProd && storedProd > 0 ? storedProd : null),
    attendance_score: scores.attendance ?? (storedAtt && storedAtt > 0 ? storedAtt : null),
    cnss_number: ep?.cnss_number as string | null,
    cin_number: ep?.cin_number as string | null,
    salary_base: ep?.salary_base != null ? Number(ep.salary_base) : null,
    address: ep?.address as string | null,
    emergency_contact: ep?.emergency_contact as string | null,
  };
}

export async function loadStaffList(options?: { includeInactive?: boolean }) {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, staff: [] as StaffMember[] };
  }

  const admin = createAdminClient();
  let query = admin
    .from("staff_profiles")
    .select(
      "id, first_name, last_name, email, role, department, job_title, phone, hire_date, hourly_rate, is_active"
    )
    .order("last_name");

  if (!options?.includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[loadStaffList]", error.message);
    return { source: "supabase" as const, staff: [] as StaffMember[] };
  }

  if (!data?.length) {
    return { source: "supabase" as const, staff: [] as StaffMember[] };
  }

  const ids = data.map((s) => s.id);
  const { data: profiles } = await admin
    .from("employee_profiles")
    .select(
      "staff_id, productivity_score, attendance_score, cnss_number, cin_number, salary_base, address, emergency_contact"
    )
    .in("staff_id", ids);

  const profileMap = new Map((profiles ?? []).map((p) => [p.staff_id, p]));
  const scoreMap = await computeActivityScores(admin, ids);

  return {
    source: "supabase" as const,
    staff: data.map((s) =>
      mapStaffRow(s, profileMap.get(s.id), scoreMap.get(s.id) ?? { productivity: null, attendance: null })
    ),
  };
}

export async function loadStaffById(id: string) {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, staff: null };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("staff_profiles")
    .select(
      "id, first_name, last_name, email, role, department, job_title, phone, hire_date, hourly_rate, is_active"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) {
    return { source: "supabase" as const, staff: null };
  }

  const { data: ep } = await admin
    .from("employee_profiles")
    .select(
      "staff_id, productivity_score, attendance_score, cnss_number, cin_number, salary_base, address, emergency_contact"
    )
    .eq("staff_id", id)
    .maybeSingle();

  const scoreMap = await computeActivityScores(admin, [id]);
  const scores = scoreMap.get(id) ?? { productivity: null, attendance: null };

  return {
    source: "supabase" as const,
    staff: mapStaffRow(data, ep ?? undefined, scores),
  };
}

export async function loadHrDashboard(): Promise<{
  source: HrDataSource;
  stats: TeamDashboardStats;
  hoursChart: { day: string; hours: number; billable: number }[];
  productivityChart: { month: string; score: number }[];
  insights: ReturnType<typeof generateAiInsights>;
}> {
  if (!isSupabaseAdminConfigured()) {
    return {
      source: "unconfigured",
      stats: EMPTY_STATS,
      hoursChart: [],
      productivityChart: [],
      insights: [],
    };
  }

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const [staffRes, attendanceRes, tasksRes, timesheetsRes, dossiersRes, obligationsRes] =
    await Promise.all([
      admin.from("staff_profiles").select("id").eq("is_active", true),
      admin.from("attendance_records").select("status, is_late").eq("attendance_date", today),
      admin
        .from("hr_tasks")
        .select("id", { count: "exact", head: true })
        .eq("status", "completed")
        .gte("completed_at", `${today}T00:00:00`),
      admin.from("timesheets").select("hours, billable, worked_on").eq("worked_on", today),
      admin.from("dossiers").select("id", { count: "exact", head: true }).in("status", ["open", "in_progress"]),
      admin
        .from("obligations")
        .select("id", { count: "exact", head: true })
        .eq("status", "en_retard"),
    ]);

  const attendance = attendanceRes.data ?? [];
  const weekStart = sinceDays(7);

  const weekTs = await admin
    .from("timesheets")
    .select("staff_id, hours, billable, worked_on, staff_profiles(first_name, last_name)")
    .gte("worked_on", weekStart);

  const entries: TimesheetEntry[] = (weekTs.data ?? []).map((row) => ({
    id: "",
    staff_id: row.staff_id,
    staff_name: staffNameFromJoin(row.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
    worked_on: "",
    hours: Number(row.hours),
    time_category: "productive" as const,
    billable: row.billable,
  }));

  const metrics = aggregateProductivityByStaff(entries, {}, {});
  const avgProductivityScore =
    metrics.length > 0
      ? Math.round(metrics.reduce((s, m) => s + m.efficiencyScore, 0) / metrics.length)
      : 0;

  const stats: TeamDashboardStats = {
    totalEmployees: staffRes.data?.length ?? 0,
    presentToday: attendance.filter((a) => a.status === "present" || a.status === "remote").length,
    absentToday: attendance.filter((a) => a.status === "absent").length,
    lateToday: attendance.filter((a) => a.is_late).length,
    remoteToday: attendance.filter((a) => a.status === "remote").length,
    activeDossiers: dossiersRes.count ?? 0,
    tasksCompletedToday: tasksRes.count ?? 0,
    delayedObligations: obligationsRes.count ?? 0,
    totalTrackedHours: (timesheetsRes.data ?? []).reduce(
      (s, t) => s + Number((t as { hours: number }).hours),
      0
    ),
    avgProductivityScore,
  };

  const dayLabels = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const hoursChart = dayLabels.map((day, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    const rows = (weekTs.data ?? []).filter((r) => String(r.worked_on) === key);
    const hours = rows.reduce((s, r) => s + Number(r.hours), 0);
    const billable = rows
      .filter((r) => r.billable)
      .reduce((s, r) => s + Number(r.hours), 0);
    return { day, hours: Math.round(hours * 10) / 10, billable: Math.round(billable * 10) / 10 };
  });

  const { staff } = await loadStaffList();
  const productivityChart = staff
    .filter((s) => s.productivity_score != null)
    .slice(0, 6)
    .map((s) => ({
      month: s.first_name,
      score: s.productivity_score!,
    }));

  const insights = metrics.length > 0 ? generateAiInsights(stats, metrics) : [];

  return {
    source: "supabase",
    stats,
    hoursChart,
    productivityChart,
    insights,
  };
}

export async function loadHrTasks() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, tasks: [] };
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hr_tasks")
    .select(
      "id, title, description, status, priority, assigned_to, dossier_id, client_id, due_date, mission_id, created_at, staff_profiles!hr_tasks_assigned_to_fkey(first_name, last_name)"
    )
    .neq("status", "archived")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("[loadHrTasks]", error.message);
    return { source: "supabase" as const, tasks: [] };
  }

  return {
    source: "supabase" as const,
    tasks: (data ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      assigned_to: t.assigned_to,
      assignee_name: staffNameFromJoin(t.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
      dossier_id: t.dossier_id,
      client_id: t.client_id,
      due_date: t.due_date,
      mission_id: t.mission_id,
      created_at: t.created_at,
    })),
  };
}

export async function loadAttendance() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, records: [] };
  }
  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await admin
    .from("attendance_records")
    .select(
      "id, staff_id, attendance_date, check_in_at, check_out_at, status, is_late, late_minutes, total_hours, staff_profiles(first_name, last_name)"
    )
    .eq("attendance_date", today);

  if (error) {
    console.error("[loadAttendance]", error.message);
    return { source: "supabase" as const, records: [] };
  }

  return {
    source: "supabase" as const,
    records: (data ?? []).map((r) => ({
      id: r.id,
      staff_id: r.staff_id,
      staff_name: staffNameFromJoin(r.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
      attendance_date: r.attendance_date,
      check_in_at: r.check_in_at,
      check_out_at: r.check_out_at,
      status: r.status,
      is_late: r.is_late,
      late_minutes: r.late_minutes,
      total_hours: r.total_hours,
    })),
  };
}

export async function loadLeaves() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, leaves: [] };
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("leave_requests")
    .select(
      "id, staff_id, leave_type, start_date, end_date, days_count, status, reason, staff_profiles(first_name, last_name)"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[loadLeaves]", error.message);
    return { source: "supabase" as const, leaves: [] };
  }

  return {
    source: "supabase" as const,
    leaves: (data ?? []).map((l) => ({
      id: l.id,
      staff_id: l.staff_id,
      staff_name: staffNameFromJoin(l.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
      leave_type: l.leave_type,
      start_date: l.start_date,
      end_date: l.end_date,
      days_count: Number(l.days_count),
      status: l.status,
      reason: l.reason,
    })),
  };
}

export async function loadNotifications() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, notifications: [] };
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hr_notifications")
    .select("id, title, body, notification_type, severity, is_read, created_at")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("[loadNotifications]", error.message);
    return { source: "supabase" as const, notifications: [] };
  }
  return { source: "supabase" as const, notifications: data ?? [] };
}

export async function loadTimesheets(limit = 50) {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, entries: [] };
  }
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("timesheets")
    .select(
      "id, staff_id, client_id, dossier_id, obligation_id, mission_id, worked_on, hours, task_type, time_category, description, billable, staff_profiles(first_name, last_name)"
    )
    .order("worked_on", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("[loadTimesheets]", error.message);
    return { source: "supabase" as const, entries: [] };
  }

  return {
    source: "supabase" as const,
    entries: (data ?? []).map((t) => ({
      id: t.id,
      staff_id: t.staff_id,
      staff_name: staffNameFromJoin(t.staff_profiles as Parameters<typeof staffNameFromJoin>[0]),
      client_id: t.client_id,
      dossier_id: t.dossier_id,
      obligation_id: t.obligation_id,
      mission_id: t.mission_id,
      worked_on: t.worked_on,
      hours: Number(t.hours),
      task_type: t.task_type,
      time_category: t.time_category ?? "productive",
      description: t.description,
      billable: t.billable,
    })),
  };
}

export async function loadDossierAssignments() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, rows: [] as Array<{
      id: string;
      ref: string;
      client: string;
      staff: string;
      priority: string;
      load: string;
    }> };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("dossiers")
    .select(
      "id, reference, title, priority, status, clients(raison_sociale, name), staff_profiles!dossiers_assigned_to_fkey(first_name, last_name)"
    )
    .in("status", ["open", "in_progress"])
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error("[loadDossierAssignments]", error.message);
    return { source: "supabase" as const, rows: [] };
  }

  return {
    source: "supabase" as const,
    rows: (data ?? []).map((d) => {
      const client = d.clients as { raison_sociale?: string; name?: string } | { raison_sociale?: string; name?: string }[] | null;
      const c = Array.isArray(client) ? client[0] : client;
      const staffName = staffNameFromJoin(
        d.staff_profiles as Parameters<typeof staffNameFromJoin>[0]
      );
      return {
        id: d.id,
        ref: (d as { reference?: string }).reference ?? d.id.slice(0, 8),
        client: c?.raison_sociale ?? c?.name ?? "—",
        staff: staffName ?? "Non affecté",
        priority: (d as { priority?: string }).priority ?? "—",
        load: "—",
      };
    }),
  };
}

/** @deprecated Utiliser preparePayrollPeriod depuis lib/hr/payroll/prepare */
export async function loadPayrollPreview() {
  if (!isSupabaseAdminConfigured()) {
    return { source: "unconfigured" as const, rows: [] };
  }
  const d = new Date();
  const period = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const { preparePayrollPeriod } = await import("@/lib/hr/payroll/prepare");
  const result = await preparePayrollPeriod(period);
  return {
    source: result.source,
    rows: result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      worked: r.worked_hours,
      overtime: r.overtime_hours,
      delays: r.delay_count,
      absences: r.absence_days,
      bonus: r.total_bonus,
    })),
  };
}

export async function loadAnalyticsComparison() {
  const { staff, source } = await loadStaffList();
  if (source === "unconfigured" || staff.length === 0) {
    return { source, comparison: [], trend: [] as { month: string; score: number }[] };
  }

  const comparison = staff.map((s) => ({
    name: s.first_name,
    productivity: s.productivity_score ?? 0,
    attendance: s.attendance_score ?? 0,
    hasProductivity: s.productivity_score != null,
    hasAttendance: s.attendance_score != null,
  }));

  const trend = staff
    .filter((s) => s.productivity_score != null)
    .map((s) => ({ month: s.first_name, score: s.productivity_score! }));

  return { source, comparison, trend };
}
