import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  reportByClient,
  reportByEmployee,
  reportByMission,
  reportByObligation,
  reportHistory,
} from "@/lib/hr/timesheet/reports";
import { canManageTimesheets } from "@/lib/hr/timesheet/permissions";
import { resolveTimesheetAccess } from "@/lib/hr/timesheet/team";
import type { PeriodFilter } from "@/lib/hr/timesheet/types";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "employee";
  const period = (searchParams.get("period") ?? "month") as PeriodFilter;
  const from = searchParams.get("from") ?? undefined;
  const to = searchParams.get("to") ?? undefined;

  if (type === "client") {
    const data = await reportByClient(period, from, to);
    return NextResponse.json({ ok: true, type, data });
  }
  if (type === "obligation") {
    const data = await reportByObligation(period, from, to);
    return NextResponse.json({ ok: true, type, data });
  }
  if (type === "mission") {
    const data = await reportByMission(period, from, to);
    return NextResponse.json({ ok: true, type, data });
  }

  const scope = await resolveTimesheetAccess(session.userId, session.role);

  if (type === "history") {
    const staffFilter =
      scope.mode === "self"
        ? session.userId
        : searchParams.get("staff_id") ?? undefined;
    let data = await reportHistory(period, from, to, staffFilter);
    if (scope.mode === "team" && scope.staffIds) {
      const allowed = new Set(scope.staffIds);
      data = data.filter((r) => allowed.has(r.staffId));
    }
    return NextResponse.json({ ok: true, type, data });
  }

  const data = await reportByEmployee(period, from, to);
  if (scope.mode === "self") {
    return NextResponse.json({
      ok: true,
      type: "employee",
      data: data.filter((r) => r.employeeId === session.userId),
    });
  }
  if (scope.mode === "team" && scope.staffIds) {
    const allowed = new Set(scope.staffIds);
    return NextResponse.json({
      ok: true,
      type: "employee",
      data: data.filter((r) => allowed.has(r.employeeId)),
    });
  }
  return NextResponse.json({ ok: true, type: "employee", data });
}
