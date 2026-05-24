import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { canManageHrTasks, canViewAllHrTasks } from "@/lib/hr/tasks/permissions";
import {
  getHrTaskById,
  updateHrTask,
  deleteHrTask,
  listTaskComments,
  listTaskActivity,
} from "@/lib/hr/tasks/repository";
import { recordTaskTime } from "@/lib/hr/tasks/timesheet-bridge";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const { id } = await ctx.params;
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Non configuré" }, { status: 503 });
  }

  const task = await getHrTaskById(id);
  if (!task) return NextResponse.json({ error: "Tâche introuvable" }, { status: 404 });

  if (!canViewAllHrTasks(session.role) && task.assigned_to !== session.userId) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const [comments, activity] = await Promise.all([listTaskComments(id), listTaskActivity(id)]);
  return NextResponse.json({ ok: true, task, comments, activity });
}

export async function PATCH(request: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageHrTasks(session.role)) {
    return NextResponse.json({ error: "Modification non autorisée" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await request.json();
  const userId = session.userId !== "dev-bypass" ? session.userId : null;

  if (body.record_time_minutes && userId) {
    const staffId = (body.staff_id as string) ?? userId;
    const tr = await recordTaskTime({
      taskId: id,
      staffId,
      minutes: Number(body.record_time_minutes),
      description: body.time_description as string | undefined,
    });
    if (!tr.ok) return NextResponse.json({ error: tr.error }, { status: 500 });
  }

  const { record_time_minutes: _r, staff_id: _s, time_description: _d, ...patch } = body;
  const result = await updateHrTask(id, patch, userId);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });

  const task = await getHrTaskById(id);
  return NextResponse.json({ ok: true, task });
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageHrTasks(session.role)) {
    return NextResponse.json({ error: "Suppression non autorisée" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const result = await deleteHrTask(id);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
