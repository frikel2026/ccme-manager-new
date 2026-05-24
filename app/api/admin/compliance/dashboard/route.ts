import { NextResponse } from "next/server";
import { getStaffSessionFromRequest } from "@/lib/auth/require-staff";
import { loadComplianceDashboard } from "@/lib/compliance/data";

export const runtime = "nodejs";

export async function GET() {
  const session = await getStaffSessionFromRequest();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = await loadComplianceDashboard();
  return NextResponse.json({ ok: true, ...data });
}
