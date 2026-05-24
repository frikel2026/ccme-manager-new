import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { staffFullName } from "@/lib/auth/staff-roles";
import { ACTIVE_TASK_STATUSES } from "./constants";
import type {
  HrTaskRow,
  HrTaskFilters,
  HrTaskComment,
  HrTaskActivity,
  HrTaskLookups,
  EmployeeTaskStats,
} from "./types";
import type { HrTaskStatus } from "@/lib/hr/types";

const TASK_SELECT = `
  id, title, description, task_type, status, priority,
  assigned_to, created_by, client_id, dossier_id, obligation_id, mission_id,
  due_date, start_date, completed_at, estimated_minutes, spent_minutes,
  depends_on, recurrence_rule, attachments, comments_count,
  created_at, updated_at,
  staff_profiles!hr_tasks_assigned_to_fkey(first_name, last_name)
`;

function staffNameFromJoin(
  p: { first_name?: string; last_name?: string } | { first_name?: string; last_name?: string }[] | null
): string | null {
  const row = Array.isArray(p) ? p[0] : p;
  if (!row) return null;
  return staffFullName(row.first_name ?? "", row.last_name ?? "");
}

function isLate(dueDate: string | null, status: string): boolean {
  if (!dueDate || status === "completed" || status === "cancelled" || status === "archived") {
    return false;
  }
  return dueDate < new Date().toISOString().slice(0, 10);
}

function mapRow(raw: Record<string, unknown>): HrTaskRow {
  const status = raw.status as HrTaskStatus;
  return {
    id: raw.id as string,
    title: raw.title as string,
    description: (raw.description as string) ?? null,
    task_type: (raw.task_type as string) ?? "internal",
    status,
    priority: raw.priority as HrTaskRow["priority"],
    assigned_to: (raw.assigned_to as string) ?? null,
    assignee_name: staffNameFromJoin(
      raw.staff_profiles as Parameters<typeof staffNameFromJoin>[0]
    ),
    created_by: (raw.created_by as string) ?? null,
    client_id: (raw.client_id as string) ?? null,
    dossier_id: (raw.dossier_id as string) ?? null,
    obligation_id: (raw.obligation_id as string) ?? null,
    mission_id: (raw.mission_id as string) ?? null,
    due_date: (raw.due_date as string) ?? null,
    start_date: (raw.start_date as string) ?? null,
    completed_at: (raw.completed_at as string) ?? null,
    estimated_minutes: Number(raw.estimated_minutes) || 0,
    spent_minutes: Number(raw.spent_minutes) || 0,
    depends_on: (raw.depends_on as string) ?? null,
    recurrence_rule: (raw.recurrence_rule as string) ?? null,
    attachments: Array.isArray(raw.attachments) ? raw.attachments : [],
    comments_count: Number(raw.comments_count) || 0,
    is_late: isLate((raw.due_date as string) ?? null, status),
    created_at: raw.created_at as string,
    updated_at: raw.updated_at as string,
  };
}

export async function loadTaskLookups(): Promise<HrTaskLookups> {
  if (!isSupabaseAdminConfigured()) return { staff: [], clients: [] };
  const admin = createAdminClient();
  const [staffRes, clientsRes] = await Promise.all([
    admin
      .from("staff_profiles")
      .select("id, first_name, last_name")
      .eq("is_active", true)
      .order("last_name"),
    admin.from("clients").select("id, raison_sociale, name").order("raison_sociale").limit(200),
  ]);

  return {
    staff: (staffRes.data ?? []).map((s) => ({
      id: s.id,
      name: staffFullName(s.first_name, s.last_name),
    })),
    clients: (clientsRes.data ?? []).map((c) => ({
      id: String(c.id),
      name: String((c as { raison_sociale?: string; name?: string }).raison_sociale ?? (c as { name?: string }).name ?? "Client"),
    })),
  };
}

export async function listHrTasks(
  filters: HrTaskFilters,
  options?: { limit?: number; staffScope?: string | null }
): Promise<HrTaskRow[]> {
  if (!isSupabaseAdminConfigured()) return [];
  const admin = createAdminClient();
  let q = admin.from("hr_tasks").select(TASK_SELECT);

  if (options?.staffScope) {
    q = q.eq("assigned_to", options.staffScope);
  } else if (filters.staff_id) {
    q = q.eq("assigned_to", filters.staff_id);
  }

  if (filters.status && filters.status !== "all") {
    q = q.eq("status", filters.status);
  } else if (!filters.completed_only) {
    q = q.neq("status", "archived");
  }

  if (filters.priority) q = q.eq("priority", filters.priority);
  if (filters.client_id) q = q.eq("client_id", filters.client_id);
  if (filters.task_type) q = q.eq("task_type", filters.task_type);

  if (filters.completed_only) {
    q = q.eq("status", "completed");
  }

  if (filters.period === "week") {
    const start = new Date();
    start.setDate(start.getDate() - start.getDay() + 1);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    q = q.gte("due_date", start.toISOString().slice(0, 10)).lte("due_date", end.toISOString().slice(0, 10));
  } else if (filters.period === "month") {
    const d = new Date();
    const from = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    q = q.gte("due_date", from).lte("due_date", end.toISOString().slice(0, 10));
  }

  q = q.order("due_date", { ascending: true, nullsFirst: false }).order("created_at", {
    ascending: false,
  });

  const limit = options?.limit ?? 200;
  q = q.limit(limit);

  const { data, error } = await q;
  if (error) {
    console.error("[listHrTasks]", error.message);
    return [];
  }

  let rows = (data ?? []).map((r) => mapRow(r as Record<string, unknown>));

  if (filters.search?.trim()) {
    const s = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (t) =>
        t.title.toLowerCase().includes(s) ||
        (t.description?.toLowerCase().includes(s) ?? false) ||
        (t.assignee_name?.toLowerCase().includes(s) ?? false)
    );
  }

  if (filters.late_only) {
    rows = rows.filter((t) => t.is_late);
  }

  return rows;
}

export async function getHrTaskById(id: string): Promise<HrTaskRow | null> {
  if (!isSupabaseAdminConfigured()) return null;
  const admin = createAdminClient();
  const { data, error } = await admin.from("hr_tasks").select(TASK_SELECT).eq("id", id).maybeSingle();
  if (error || !data) return null;
  return mapRow(data as Record<string, unknown>);
}

export async function createHrTask(
  payload: Record<string, unknown>,
  createdBy: string | null
): Promise<{ id?: string; error?: string }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hr_tasks")
    .insert({
      title: payload.title,
      description: payload.description ?? null,
      task_type: payload.task_type ?? "internal",
      status: payload.status ?? "todo",
      priority: payload.priority ?? "medium",
      assigned_to: payload.assigned_to ?? null,
      created_by: createdBy,
      client_id: payload.client_id ?? null,
      dossier_id: payload.dossier_id ?? null,
      obligation_id: payload.obligation_id ?? null,
      mission_id: payload.mission_id ?? null,
      due_date: payload.due_date || null,
      start_date: payload.start_date || null,
      estimated_minutes: payload.estimated_minutes ?? 0,
      depends_on: payload.depends_on ?? null,
      recurrence_rule: payload.recurrence_rule ?? null,
      attachments: payload.attachments ?? [],
      metadata: payload.metadata ?? {},
    })
    .select("id")
    .single();

  if (error) return { error: error.message };
  if (data?.id && createdBy) {
    await logTaskActivity(data.id, createdBy, "created", null, payload.title as string);
  }
  return { id: data?.id };
}

export async function updateHrTask(
  id: string,
  payload: Record<string, unknown>,
  userId: string | null
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const existing = await getHrTaskById(id);

  const patch: Record<string, unknown> = {};
  const fields = [
    "title",
    "description",
    "task_type",
    "status",
    "priority",
    "assigned_to",
    "client_id",
    "dossier_id",
    "obligation_id",
    "mission_id",
    "due_date",
    "start_date",
    "estimated_minutes",
    "spent_minutes",
    "depends_on",
    "recurrence_rule",
    "attachments",
    "metadata",
  ];
  for (const f of fields) {
    if (f in payload) patch[f] = payload[f];
  }

  if (payload.status === "completed" && !patch.completed_at) {
    patch.completed_at = new Date().toISOString();
  }
  if (payload.status && payload.status !== "completed") {
    patch.completed_at = null;
  }

  const { error } = await admin.from("hr_tasks").update(patch).eq("id", id);
  if (error) return { error: error.message };

  if (userId && existing) {
    if (payload.status && payload.status !== existing.status) {
      await logTaskActivity(id, userId, "status_change", existing.status, payload.status as string);
    }
    if (payload.assigned_to && payload.assigned_to !== existing.assigned_to) {
      await logTaskActivity(id, userId, "assigned", existing.assigned_to, payload.assigned_to as string);
    }
  }
  return {};
}

export async function deleteHrTask(id: string): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("hr_tasks").delete().eq("id", id);
  if (error) return { error: error.message };
  return {};
}

export async function logTaskActivity(
  taskId: string,
  userId: string | null,
  action: string,
  oldValue: string | null,
  newValue: string | null
) {
  const admin = createAdminClient();
  await admin.from("hr_task_activity").insert({
    task_id: taskId,
    user_id: userId,
    action,
    old_value: oldValue,
    new_value: newValue,
  });
}

export async function listTaskComments(taskId: string): Promise<HrTaskComment[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("hr_task_comments")
    .select("id, task_id, user_id, comment, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });

  const userIds = [...new Set((data ?? []).map((c) => c.user_id).filter(Boolean))] as string[];
  const nameMap = new Map<string, string>();
  if (userIds.length) {
    const { data: staff } = await admin
      .from("staff_profiles")
      .select("id, first_name, last_name")
      .in("id", userIds);
    for (const s of staff ?? []) {
      nameMap.set(s.id, staffFullName(s.first_name, s.last_name));
    }
  }

  return (data ?? []).map((c) => ({
    id: c.id,
    task_id: c.task_id,
    user_id: c.user_id,
    comment: c.comment,
    created_at: c.created_at,
    author_name: c.user_id ? nameMap.get(c.user_id) ?? null : null,
  }));
}

export async function addTaskComment(
  taskId: string,
  userId: string | null,
  comment: string
): Promise<{ error?: string }> {
  const admin = createAdminClient();
  const { error } = await admin.from("hr_task_comments").insert({
    task_id: taskId,
    user_id: userId,
    comment: comment.trim(),
  });
  if (error) return { error: error.message };
  if (userId) await logTaskActivity(taskId, userId, "comment", null, "comment_added");
  return {};
}

export async function listTaskActivity(taskId: string): Promise<HrTaskActivity[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("hr_task_activity")
    .select("id, task_id, action, old_value, new_value, user_id, created_at")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as HrTaskActivity[];
}

export async function getEmployeeTaskStats(staffId: string): Promise<EmployeeTaskStats> {
  const tasks = await listHrTasks({}, { staffScope: staffId, limit: 500 });
  const active = tasks.filter((t) => ACTIVE_TASK_STATUSES.includes(t.status));
  const completed = tasks.filter((t) => t.status === "completed");
  const late = active.filter((t) => t.is_late);
  const by_type: Record<string, number> = {};
  for (const t of tasks) {
    by_type[t.task_type] = (by_type[t.task_type] ?? 0) + 1;
  }
  return {
    assigned: active.length,
    completed: completed.length,
    late: late.length,
    spent_minutes: tasks.reduce((a, t) => a + t.spent_minutes, 0),
    by_type,
  };
}

/** Préparation analytics — agrégats bruts */
export async function computeTaskAnalytics(filters: HrTaskFilters) {
  const tasks = await listHrTasks(filters, { limit: 500 });
  const byEmployee: Record<string, { completed: number; late: number; minutes: number; name: string }> =
    {};
  const byClient: Record<string, number> = {};
  let totalLate = 0;

  for (const t of tasks) {
    const key = t.assigned_to ?? "unassigned";
    if (!byEmployee[key]) {
      byEmployee[key] = {
        completed: 0,
        late: 0,
        minutes: 0,
        name: t.assignee_name ?? "Non assigné",
      };
    }
    if (t.status === "completed") byEmployee[key].completed += 1;
    if (t.is_late) {
      byEmployee[key].late += 1;
      totalLate += 1;
    }
    byEmployee[key].minutes += t.spent_minutes;
    if (t.client_id) byClient[t.client_id] = (byClient[t.client_id] ?? 0) + t.spent_minutes;
  }

  return { tasks, byEmployee, byClient, totalLate, totalTasks: tasks.length };
}
