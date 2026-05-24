import { createAdminClient } from "@/lib/supabase/admin";

/** Tâches avec dates pour intégration planning / calendrier. */
export async function getTasksForPlanningRange(from: string, to: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hr_tasks")
    .select(
      "id, title, status, priority, assigned_to, start_date, due_date, client_id, dossier_id, task_type"
    )
    .not("status", "in", '("completed","archived","cancelled")')
    .or(`and(due_date.gte.${from},due_date.lte.${to}),and(start_date.gte.${from},start_date.lte.${to})`)
    .order("due_date", { ascending: true });

  if (error) {
    console.error("[getTasksForPlanningRange]", error.message);
    return [];
  }
  return data ?? [];
}

/** Crée un créneau planning lié à une tâche (phase 2). */
export async function syncTaskToPlanningSlot(taskId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: task } = await admin
    .from("hr_tasks")
    .select("id, title, assigned_to, start_date, due_date, priority")
    .eq("id", taskId)
    .maybeSingle();

  if (!task?.assigned_to || !task.due_date) return;

  const start = task.start_date ?? task.due_date;
  const startsAt = `${start}T09:00:00+00:00`;
  const endsAt = `${task.due_date}T17:00:00+00:00`;

  await admin.from("planning_slots").upsert(
    {
      staff_id: task.assigned_to,
      title: task.title,
      slot_type: "task",
      starts_at: startsAt,
      ends_at: endsAt,
      task_id: task.id,
      priority: task.priority ?? "medium",
    },
    { onConflict: "id", ignoreDuplicates: false }
  );
}
