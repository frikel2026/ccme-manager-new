import { createAdminClient } from "@/lib/supabase/admin";

/** Enregistre le temps passé sur une tâche (timesheet + cumul spent_minutes). */
export async function recordTaskTime(input: {
  taskId: string;
  staffId: string;
  minutes: number;
  workedOn?: string;
  description?: string;
}): Promise<{ ok: boolean; timesheetId?: string; error?: string }> {
  const admin = createAdminClient();
  const hours = Math.round((input.minutes / 60) * 100) / 100;
  const workedOn = input.workedOn ?? new Date().toISOString().slice(0, 10);

  const { data: task } = await admin
    .from("hr_tasks")
    .select("client_id, dossier_id, obligation_id, mission_id, spent_minutes, title")
    .eq("id", input.taskId)
    .maybeSingle();

  if (!task) return { ok: false, error: "Tâche introuvable" };

  const { data: ts, error: tsErr } = await admin
    .from("timesheets")
    .insert({
      staff_id: input.staffId,
      task_id: input.taskId,
      client_id: task.client_id,
      dossier_id: task.dossier_id,
      obligation_id: task.obligation_id,
      mission_id: task.mission_id,
      worked_on: workedOn,
      hours,
      task_type: "hr_task",
      category_code: "preparation_interne",
      time_category: "productive",
      productivity_type: "productive",
      billing_status: "non_facture",
      validation_status: "brouillon",
      description: input.description ?? `Tâche: ${task.title}`,
      billable: true,
    })
    .select("id")
    .single();

  if (tsErr) return { ok: false, error: tsErr.message };

  const newSpent = (Number(task.spent_minutes) || 0) + input.minutes;
  await admin.from("hr_tasks").update({ spent_minutes: newSpent }).eq("id", input.taskId);

  return { ok: true, timesheetId: ts?.id };
}
