import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadExecutiveDashboard } from "@/lib/dashboard/executive-dashboard";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const data = await loadExecutiveDashboard();
  return NextResponse.json({ ok: true, ...data });
}
