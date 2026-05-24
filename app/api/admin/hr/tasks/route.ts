import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { canManageHrTasks, taskListStaffFilter } from "@/lib/hr/tasks/permissions";
import {
  listHrTasks,
  createHrTask,
  loadTaskLookups,
} from "@/lib/hr/tasks/repository";
import type { HrTaskFilters } from "@/lib/hr/tasks/types";

export const runtime = "nodejs";

function parseFilters(url: URL): HrTaskFilters {
  return {
    staff_id: url.searchParams.get("staff_id") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    priority: url.searchParams.get("priority") ?? undefined,
    client_id: url.searchParams.get("client_id") ?? undefined,
    task_type: url.searchParams.get("task_type") ?? undefined,
    search: url.searchParams.get("search") ?? undefined,
    late_only: url.searchParams.get("late_only") === "1",
    completed_only: url.searchParams.get("completed_only") === "1",
    period: (url.searchParams.get("period") as HrTaskFilters["period"]) ?? "all",
  };
}

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ ok: true, source: "unconfigured", tasks: [], lookups: { staff: [], clients: [] } });
  }

  const url = new URL(request.url);
  const filters = parseFilters(url);
  const staffScope = taskListStaffFilter(session.role, session.userId);
  const tasks = await listHrTasks(filters, { staffScope });
  const lookups = url.searchParams.get("lookups") === "1" ? await loadTaskLookups() : undefined;

  return NextResponse.json({ ok: true, source: "supabase", tasks, lookups });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  if (!canManageHrTasks(session.role)) {
    return NextResponse.json({ error: "Création non autorisée" }, { status: 403 });
  }
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: "Supabase non configuré" }, { status: 503 });
  }

  const body = await request.json();
  const createdBy = session.userId !== "dev-bypass" ? session.userId : null;
  const result = await createHrTask(body, createdBy);
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, id: result.id });
}
