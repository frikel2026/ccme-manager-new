import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadTimesheetContext } from "@/lib/hr/timesheet/context";
import { canManageTimesheets } from "@/lib/hr/timesheet/permissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const clientId = searchParams.get("client_id");
  const staffId = searchParams.get("staff_id") ?? session.userId;

  const result = await loadTimesheetContext({
    clientId: clientId || null,
    staffId: staffId !== "dev-bypass" ? staffId : null,
    dossierId: searchParams.get("dossier_id"),
    obligationId: searchParams.get("obligation_id"),
    missionId: searchParams.get("mission_id"),
  });

  const { hints, errors, ...context } = result;
  return NextResponse.json({ ok: true, context: { ...context, hints, errors } });
}
