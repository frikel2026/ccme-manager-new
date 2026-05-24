import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadHrDashboard } from "@/lib/hr/data";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { insights, source } = await loadHrDashboard();
  return NextResponse.json({ ok: true, insights, source });
}
