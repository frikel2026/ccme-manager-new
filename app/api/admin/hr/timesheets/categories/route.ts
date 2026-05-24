import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadTimesheetCategories, upsertTimesheetCategory } from "@/lib/hr/timesheet/categories";
import { canManageTimesheets } from "@/lib/hr/timesheet/permissions";
import { canManageHrTeam } from "@/lib/hr/permissions";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageTimesheets(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const activeOnly = new URL(request.url).searchParams.get("all") !== "1";
  const categories = await loadTimesheetCategories(activeOnly);
  return NextResponse.json({ ok: true, categories });
}

export async function PATCH(request: Request) {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageHrTeam(session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const result = await upsertTimesheetCategory({
    code: body.code,
    label: body.label,
    description: body.description,
    isProductive: body.is_productive ?? body.isProductive ?? true,
    isBillableDefault: body.is_billable_default ?? body.isBillableDefault ?? true,
    isActive: body.is_active ?? body.isActive,
    sortOrder: body.sort_order ?? body.sortOrder,
  });

  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 500 });
  return NextResponse.json({ ok: true });
}
