import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { hasHrPermission } from "@/lib/hr/permissions";
import { loadEmployeeFormReferentials } from "@/lib/hr/referentials/repository";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasHrPermission(session.role, "hr.view")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  const { options, error } = await loadEmployeeFormReferentials();
  return NextResponse.json({ ok: true, options, error });
}
