import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import {
  computeEmployeePerformance,
  loadPerformanceReview,
  savePerformanceReview,
} from "@/lib/hr/timesheet/performance";
import {
  canEditPerformanceReviews,
  canManageTimesheets,
} from "@/lib/hr/timesheet/permissions";
import { canAccessStaff, resolveTimesheetAccess } from "@/lib/hr/timesheet/team";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get("employee_id");
  const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);
  const year = Number(searchParams.get("year") ?? new Date().getFullYear());

  const targetId = employeeId ?? session.userId;
  if (!targetId || targetId === "dev-bypass") {
    return NextResponse.json({ error: "employee_id requis" }, { status: 400 });
  }
  const scope = await resolveTimesheetAccess(session.userId, session.role);
  if (!canAccessStaff(scope, targetId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const review = await loadPerformanceReview(targetId, month, year);
  return NextResponse.json({ ok: true, review });
}

export async function POST(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canEditPerformanceReviews(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const computed = await computeEmployeePerformance(
    body.employee_id,
    body.period_month,
    body.period_year
  );

  const review = {
    ...computed,
    qualityScore: body.quality_score,
    productivityScore: body.productivity_score,
    punctualityScore: body.punctuality_score,
    reliabilityScore: body.reliability_score,
    bonusAmount: body.bonus_amount,
    bonusReason: body.bonus_reason,
    observations: body.observations,
  };

  const result = await savePerformanceReview(review, session.userId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
