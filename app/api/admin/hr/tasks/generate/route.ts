import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageHrTasks, canViewAllHrTasks } from "@/lib/hr/tasks/permissions";
import { generateHrTasksAutomatic } from "@/lib/hr/tasks/auto-generate";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canViewAllHrTasks(session.role) && !canManageHrTasks(session.role)) {
    return NextResponse.json({ error: "Génération non autorisée" }, { status: 403 });
  }

  const body = await request.json();
  const createdBy = session.userId !== "dev-bypass" ? session.userId : null;
  const result = await generateHrTasksAutomatic({
    period: body.period,
    sources: body.sources,
    createdBy,
  });

  return NextResponse.json({ ok: true, ...result });
}
