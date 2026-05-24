import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { canManageHrTasks } from "@/lib/hr/tasks/permissions";
import { addTaskComment } from "@/lib/hr/tasks/repository";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  if (!canManageHrTasks(session.role)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const body = await request.json();
  const comment = (body.comment as string)?.trim();
  if (!comment) {
    return NextResponse.json({ error: "Commentaire requis" }, { status: 400 });
  }

  const userId = session.userId !== "dev-bypass" ? session.userId : null;
  const result = await addTaskComment(id, userId, comment);
  if (result.error) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
